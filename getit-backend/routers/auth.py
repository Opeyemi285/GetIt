from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, EmailStr
from jose import JWTError, jwt
from database import supabase
from utils.security import (
    hash_password,
    verify_password,
    create_access_token,
    generate_otp,
    hash_otp,
    verify_otp_hash,
)
from utils.email import send_verification_email
from datetime import datetime, timedelta, timezone
import os

router = APIRouter(prefix="/auth", tags=["Auth"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login", auto_error=False)

MAX_OTP_ATTEMPTS = 5


def get_current_user_id(token: str = Depends(oauth2_scheme)) -> str:
    try:
        payload = jwt.decode(token, os.getenv("JWT_SECRET"), algorithms=["HS256"])
        user_id = payload.get("user_id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def get_optional_user_id(token: str | None = Depends(optional_oauth2_scheme)) -> str | None:
    """Returns the user id if a valid token is sent, otherwise None (guest)."""
    if not token:
        return None
    try:
        payload = jwt.decode(token, os.getenv("JWT_SECRET"), algorithms=["HS256"])
        return payload.get("user_id")
    except JWTError:
        return None


class RegisterStartRequest(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr


@router.post("/register/start")
def register_start(data: RegisterStartRequest):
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


class VerifyOTPRequest(BaseModel):
    email: EmailStr
    code: str


@router.post("/register/verify")
def verify_otp(data: VerifyOTPRequest):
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


class RegisterCompleteRequest(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    password: str


@router.post("/register/complete")
def register_complete(data: RegisterCompleteRequest):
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

    password_hash = hash_password(data.password)

    user = supabase.table("users").insert({
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "password_hash": password_hash,
        "is_verified": True
    }).execute()

    supabase.table("email_verifications").delete().eq("id", record["id"]).execute()

    token = create_access_token({
        "user_id": user.data[0]["id"],
        "email": data.email
    })
    return {"access_token": token, "token_type": "bearer"}


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


@router.post("/login")
def login(data: LoginRequest):
    result = supabase.table("users").select("*").eq("email", data.email).execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="No account found with this email address.")

    user = result.data[0]

    if not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect password. Please try again.")

    token = create_access_token({
        "user_id": user["id"],
        "email": user["email"]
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