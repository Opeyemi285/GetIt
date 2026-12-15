from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from database import supabase
from routers.auth import get_current_user_id
from utils.ratelimit import hit

router = APIRouter(prefix="/addresses", tags=["Addresses"])

MAX_ADDRESSES = 10
COLS = "id, label, address, is_default, created_at"


class AddressIn(BaseModel):
    label: str = Field(min_length=1, max_length=40)
    address: str = Field(min_length=3, max_length=300)
    make_default: bool = False


class AddressPatch(BaseModel):
    label: Optional[str] = Field(default=None, min_length=1, max_length=40)
    address: Optional[str] = Field(default=None, min_length=3, max_length=300)
    make_default: Optional[bool] = None


def _norm(s: str) -> str:
    return " ".join(s.lower().split())


def _mine(user_id: str) -> list[dict]:
    return (
        supabase.table("addresses").select(COLS).eq("user_id", user_id)
        .order("is_default", desc=True).order("created_at", desc=True)
        .execute().data or []
    )


def _clear_default(user_id: str) -> None:
    supabase.table("addresses").update({"is_default": False}) \
        .eq("user_id", user_id).eq("is_default", True).execute()


def _one(address_id: str, user_id: str) -> dict | None:
    try:
        rows = (
            supabase.table("addresses").select(COLS)
            .eq("id", address_id).eq("user_id", user_id).limit(1).execute().data
        )
    except Exception:  # not a valid id
        rows = []
    return rows[0] if rows else None


@router.get("")
def list_addresses(user_id: str = Depends(get_current_user_id)):
    return _mine(user_id)


@router.post("", status_code=201)
def create_address(body: AddressIn, user_id: str = Depends(get_current_user_id)):
    hit(f"addr:user:{user_id}", 30, 3600)
    label = body.label.strip()
    text = " ".join(body.address.split())
    if not label or len(text) < 3:
        raise HTTPException(status_code=400, detail="Enter a label and an address")

    existing = _mine(user_id)
    same = next((a for a in existing if _norm(a["address"]) == _norm(text)), None)
    if same:
        # the same address typed again: update its label instead of saving a duplicate
        supabase.table("addresses").update({"label": label}).eq("id", same["id"]).execute()
        row_id = same["id"]
    else:
        if len(existing) >= MAX_ADDRESSES:
            raise HTTPException(
                status_code=409,
                detail="You can save up to 10 addresses. Delete one to add another.",
            )
        row_id = supabase.table("addresses").insert({
            "user_id": user_id, "label": label, "address": text, "is_default": False,
        }).execute().data[0]["id"]

    if body.make_default or not existing:
        _clear_default(user_id)
        supabase.table("addresses").update({"is_default": True}).eq("id", row_id).execute()

    return _one(row_id, user_id)


@router.patch("/{address_id}")
def update_address(address_id: str, body: AddressPatch, user_id: str = Depends(get_current_user_id)):
    if not _one(address_id, user_id):
        raise HTTPException(status_code=404, detail="Address not found")
    changes: dict = {}
    if body.label is not None:
        changes["label"] = body.label.strip()
    if body.address is not None:
        changes["address"] = " ".join(body.address.split())
    if body.make_default is True:
        _clear_default(user_id)
        changes["is_default"] = True
    if changes:
        supabase.table("addresses").update(changes) \
            .eq("id", address_id).eq("user_id", user_id).execute()
    return _one(address_id, user_id)


@router.delete("/{address_id}")
def delete_address(address_id: str, user_id: str = Depends(get_current_user_id)):
    row = _one(address_id, user_id)
    if not row:
        raise HTTPException(status_code=404, detail="Address not found")
    supabase.table("addresses").delete().eq("id", address_id).eq("user_id", user_id).execute()
    if row["is_default"]:
        remaining = _mine(user_id)
        if remaining:  # promote the newest one
            supabase.table("addresses").update({"is_default": True}).eq("id", remaining[0]["id"]).execute()
    return {"deleted": True}