from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from database import supabase
from routers.auth import (
    LoginRequest,
    RegisterCompleteRequest,
    complete_registration,
    require_role,
)
from utils.phone import normalize_ng
from utils.security import create_access_token, verify_password, DUMMY_HASH
from utils.ratelimit import check_limit, client_ip, record_hit

router = APIRouter(prefix="/runner", tags=["Runner"])
require_runner = require_role("runner")
EDITABLE = ("incomplete", "needs_changes")


class RunnerRegisterRequest(RegisterCompleteRequest):
    accepted_terms: bool


@router.post("/auth/register/complete", status_code=201)
def runner_register_complete(data: RunnerRegisterRequest):
    if not data.accepted_terms:
        raise HTTPException(status_code=400, detail="You must accept the terms to continue")
    user, tokens = complete_registration(data, "runner")
    try:
        supabase.table("runner_profiles").insert({
            "user_id": user["id"],
            "terms_accepted_at": datetime.now(timezone.utc).isoformat(),
        }).execute()
    except Exception:
        supabase.table("users").delete().eq("id", user["id"]).execute()
        raise HTTPException(status_code=500, detail="Could not create your account. Please try again.")
    return tokens


@router.post("/auth/login")
def runner_login(data: LoginRequest, request: Request):
    ip = client_ip(request)
    check_limit(f"rlogin:email:{data.email}", 8, 900)
    check_limit(f"rlogin:ip:{ip}", 60, 900)

    rows = supabase.table("users").select("*").eq("email", data.email).execute().data
    user = rows[0] if rows else None
    ok = verify_password(data.password, user["password_hash"] if user else DUMMY_HASH)
    if not user or not ok or user.get("role") != "runner":
        record_hit(f"rlogin:email:{data.email}")
        record_hit(f"rlogin:ip:{ip}")
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token({"user_id": user["id"], "email": user["email"], "role": "runner"})
    return {"access_token": token, "token_type": "bearer"}


@router.get("/zones")
def list_zones():
    return (
        supabase.table("zones").select("id, name")
        .eq("is_active", True).order("name").execute().data or []
    )


@router.get("/me")
def me(user_id: str = Depends(require_runner)):
    users = (
        supabase.table("users").select("id, first_name, last_name, email, is_verified")
        .eq("id", user_id).limit(1).execute().data
    )
    profiles = (
        supabase.table("runner_profiles")
        .select("status, review_note, phone, zone_id, phone_verified_at, zones(name)")
        .eq("user_id", user_id).limit(1).execute().data
    )
    if not users or not profiles:
        raise HTTPException(status_code=404, detail="Runner profile not found")
    p = profiles[0]
    return {
        **users[0],
        "profile": {
            "status": p["status"],
            "review_note": p["review_note"],
            "phone": p["phone"],
            "phone_verified": p["phone_verified_at"] is not None,
            "zone_id": p["zone_id"],
            "zone_name": (p.get("zones") or {}).get("name"),
        },
    }


class ProfileIn(BaseModel):
    phone: str
    zone_id: str


@router.put("/profile")
def save_profile(body: ProfileIn, user_id: str = Depends(require_runner)):
    current = (
        supabase.table("runner_profiles").select("status, phone")
        .eq("user_id", user_id).limit(1).execute().data
    )
    if not current:
        raise HTTPException(status_code=404, detail="Runner profile not found")
    if current[0]["status"] not in EDITABLE:
        raise HTTPException(status_code=409, detail="Your details are being reviewed and cannot be changed right now")

    phone = normalize_ng(body.phone)
    if not phone:
        raise HTTPException(status_code=400, detail="Enter a valid Nigerian mobile number")

    zone = (
        supabase.table("zones").select("id")
        .eq("id", body.zone_id).eq("is_active", True).limit(1).execute().data
    )
    if not zone:
        raise HTTPException(status_code=400, detail="Choose an area from the list")

    taken = (
        supabase.table("runner_profiles").select("user_id")
        .eq("phone", phone).not_.is_("phone_verified_at", "null")
        .neq("user_id", user_id).limit(1).execute().data
    )
    if taken:
        raise HTTPException(status_code=409, detail="This number is already registered to another runner")

    update = {"phone": phone, "zone_id": body.zone_id}
    if phone != current[0]["phone"]:
        update.update({"phone_verified_at": None, "phone_verified_method": None})
    supabase.table("runner_profiles").update(update).eq("user_id", user_id).execute()
    return {"phone": phone, "zone_id": body.zone_id}