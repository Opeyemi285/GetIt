import os
from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, EmailStr, field_validator
from jose import JWTError, jwt
from database import supabase
from datetime import datetime, timedelta, timezone
from utils.security import (
    hash_password,
    verify_password,
    create_access_token,
    generate_otp,
    hash_otp,
    verify_otp_hash,
)
from utils.email import send_verification_email
from utils.ratelimit import check_limit, client_ip, hit, record_hit

router = APIRouter(prefix="/auth", tags=["Auth"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login", auto_error=False)

MAX_OTP_ATTEMPTS = 5


def _decode(token: str) -> dict:
    try:
        return jwt.decode(token, os.getenv("JWT_SECRET"), algorithms=["HS256"])
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def get_current_user_id(token: str = Depends(oauth2_scheme)) -> str:
    """Buyer routes. Tokens issued before roles existed count as buyer."""
    payload = _decode(token)
    user_id = payload.get("user_id")
    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid token")
    if payload.get("role", "buyer") != "buyer":
        raise HTTPException(status_code=403, detail="Not allowed")
    return user_id


def require_role(role: str):
    def checker(token: str = Depends(oauth2_scheme)) -> str:
        payload = _decode(token)
        user_id = payload.get("user_id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        if payload.get("role", "buyer") != role:
            raise HTTPException(status_code=403, detail="Not allowed")
        return user_id
    return checker


def get_optional_user_id(token: str | None = Depends(optional_oauth2_scheme)) -> str | None:
    """Returns the buyer's user id if a valid buyer token is sent, otherwise None (guest)."""
    if not token:
        return None
    try:
        payload = jwt.decode(token, os.getenv("JWT_SECRET"), algorithms=["HS256"])
    except JWTError:
        return None
    return payload.get("user_id") if payload.get("role", "buyer") == "buyer" else None

class EmailModel(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def lowercase_email(cls, v: str) -> str:
        return v.strip().lower()

class RegisterStartRequest(EmailModel):
    first_name: str
    last_name: str


@router.post("/register/start")
def register_start(data: RegisterStartRequest, request: Request):
    hit(f"start:email:cooldown:{data.email}", 1, 60, "Please wait a minute before requesting another code.")
    hit(f"start:email:{data.email}", 5, 3600)
    hit(f"start:ip:{client_ip(request)}", 30, 3600)
    existing = supabase.table("users").select("id").eq("email", data.email).execute()
    if existing.data:
        raise HTTPException(status_code=400, detail="Email already registered")

    otp = generate_otp()
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()

    supabase.table("email_verifications").upsert({
        "email": data.email,
        "code": hash_otp(otp),
        "expires_at": expires_at,
        "used": False,
        "attempts": 0,
    }, on_conflict="email").execute()

    send_verification_email(data.email, otp, data.first_name)
    return {"message": "Verification code sent"}


class VerifyOTPRequest(EmailModel):
    code: str


@router.post("/register/verify")
def verify_otp(data: VerifyOTPRequest, request: Request):
    hit(f"verify:email:{data.email}", 10, 600)
    hit(f"verify:ip:{client_ip(request)}", 60, 600)
    result = supabase.table("email_verifications") \
        .select("*").eq("email", data.email).eq("used", False).execute()

    if not result.data:
        raise HTTPException(status_code=400, detail="No pending verification found")

    record = result.data[0]

    if datetime.now(timezone.utc) > datetime.fromisoformat(record["expires_at"]):
        supabase.table("email_verifications").delete().eq("id", record["id"]).execute()
        raise HTTPException(status_code=400, detail="Code has expired. Please request a new one.")

    attempts = record.get("attempts", 0)
    if attempts >= MAX_OTP_ATTEMPTS:
        supabase.table("email_verifications").delete().eq("id", record["id"]).execute()
        raise HTTPException(status_code=429, detail="Too many failed attempts. Please request a new code.")

    if not verify_otp_hash(data.code, record["code"]):
        new_attempts = attempts + 1
        if new_attempts >= MAX_OTP_ATTEMPTS:
            supabase.table("email_verifications").delete().eq("id", record["id"]).execute()
            raise HTTPException(status_code=429, detail="Too many failed attempts. Please request a new code.")

        supabase.table("email_verifications").update({"attempts": new_attempts}).eq("id", record["id"]).execute()
        raise HTTPException(status_code=400, detail="Invalid code")

    completion_deadline = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
    supabase.table("email_verifications").update({
        "used": True,
        "expires_at": completion_deadline,
    }).eq("id", record["id"]).execute()

    return {"message": "Email verified successfully"}

class RegisterCompleteRequest(EmailModel):
    first_name: str
    last_name: str
    password: str


def complete_registration(data: RegisterCompleteRequest, role: str):
    if len(data.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")
    if len(data.password) > 72:
        raise HTTPException(status_code=400, detail="Password cannot be longer than 72 characters.")

    existing = supabase.table("users").select("id").eq("email", data.email).execute()
    if existing.data:
        raise HTTPException(status_code=400, detail="Email already registered")

    verified = supabase.table("email_verifications") \
        .select("*").eq("email", data.email).eq("used", True).execute()

    if not verified.data:
        raise HTTPException(status_code=400, detail="Email not verified")

    record = verified.data[0]
    if datetime.now(timezone.utc) > datetime.fromisoformat(record["expires_at"]):
        supabase.table("email_verifications").delete().eq("id", record["id"]).execute()
        raise HTTPException(status_code=400, detail="Verification session expired. Please verify your email again.")

    user = supabase.table("users").insert({
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "is_verified": True,
        "role": role,
    }).execute()

    supabase.table("email_verifications").delete().eq("id", record["id"]).execute()

    user_row = user.data[0]
    token = create_access_token({"user_id": user_row["id"], "email": data.email, "role": role})
    return user_row, {"access_token": token, "token_type": "bearer"}


@router.post("/register/complete")
def register_complete(data: RegisterCompleteRequest):
    _, tokens = complete_registration(data, "buyer")
    return tokens

class LoginRequest(EmailModel):
    password: str


@router.post("/login")
def login(data: LoginRequest, request: Request):
    ip = client_ip(request)
    check_limit(f"login:email:{data.email}", 8, 900)
    check_limit(f"login:ip:{ip}", 60, 900)

    def failed():
        record_hit(f"login:email:{data.email}")
        record_hit(f"login:ip:{ip}")

    result = supabase.table("users").select("*").eq("email", data.email).execute()

    if not result.data:
        failed()
        raise HTTPException(status_code=404, detail="No account found with this email address.")

    user = result.data[0]

    if user.get("role", "buyer") != "buyer":
        failed()
        raise HTTPException(status_code=404, detail="No account found with this email address.")

    if not verify_password(data.password, user["password_hash"]):
        failed()
        raise HTTPException(status_code=401, detail="Incorrect password. Please try again.")

    token = create_access_token({
        "user_id": user["id"],
        "email": user["email"],
        "role": "buyer"
    })
    return {"access_token": token, "token_type": "bearer"}


@router.get("/profile")
def get_profile(user_id: str = Depends(get_current_user_id)):
    result = supabase.table("users").select(
        "id, first_name, last_name, email, is_verified, created_at"
    ).eq("id", user_id).execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="User not found")

    return result.data[0]