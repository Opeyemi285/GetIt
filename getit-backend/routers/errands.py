import os
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from database import supabase
from datetime import datetime, timezone
from routers.auth import get_current_user_id  # use whatever your cart router uses to require login
from utils.ratelimit import hit

router = APIRouter(prefix="/errands", tags=["Errands"])

CURRENCY = "NGN"
DELIVERY_FEE = 1000
SERVICE_FEE = 800
LIVE_EXTRA_FEE = 0  # Shop Live pricing is not decided yet
MAX_BUDGET = 500_000


def calc_fees(shop_mode: str) -> dict:
    service = SERVICE_FEE + (LIVE_EXTRA_FEE if shop_mode == "live" else 0)
    return {
        "delivery_fee": DELIVERY_FEE,
        "service_fee": service,
        "fees": DELIVERY_FEE + service,
    }


class ErrandItemIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    note: str | None = Field(default=None, max_length=200)
    quantity: int = Field(default=1, ge=1, le=99)


class ErrandIn(BaseModel):
    place_id: str | None = None
    place_name: str = Field(min_length=1, max_length=120)
    shop_mode: Literal["list", "live"] = "list"
    budget: int = Field(gt=0, le=MAX_BUDGET)
    note: str | None = Field(default=None, max_length=500)
    delivery_label: str | None = Field(default=None, max_length=40)
    delivery_address: str = Field(min_length=3, max_length=300)
    items: list[ErrandItemIn] = Field(min_length=1, max_length=50)  # pydantic v2


# NOTE: keep /places, /places/{id} and /fees above /{errand_id}

@router.get("/places")
def search_places(q: str = Query("", max_length=60), type: str | None = None):
    query = (
        supabase.table("stores")
        .select("id, name, image_url, place_type, eta_minutes")
        .not_.is_("place_type", "null")
    )
    if q.strip():
        query = query.ilike("name", f"%{q.strip()}%")
    if type:
        query = query.eq("place_type", type)
    return query.order("sort_order").limit(20).execute().data or []


@router.get("/places/{place_id}")
def get_place(place_id: str):
    try:
        rows = (
            supabase.table("stores")
            .select("id, name, image_url, place_type, eta_minutes")
            .eq("id", place_id).limit(1).execute().data
        )
    except Exception:
        rows = []
    if not rows:
        raise HTTPException(status_code=404, detail="Place not found")
    return rows[0]


@router.get("/fees")
def get_fees():
    return {
        "list": calc_fees("list")["fees"],
        "live": calc_fees("live")["fees"],
        "currency": CURRENCY,
    }

@router.get("")
def list_errands(user_id: str = Depends(get_current_user_id)):
    return (
        supabase.table("errands")
        .select("id, place_name, shop_mode, status, amount_held, created_at, errand_items(id, name, quantity)")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .limit(50)
        .execute().data or []
    )


@router.post("", status_code=201)
def create_errand(body: ErrandIn, user_id: str = Depends(get_current_user_id)):
    hit(f"errand:user:{user_id}", 20, 3600)
    fees = calc_fees(body.shop_mode)
    amount_held = body.budget + fees["fees"]

    place_name = body.place_name.strip()
    if body.place_id:
        try:
            place = (
                supabase.table("stores").select("id, name")
                .eq("id", body.place_id).limit(1).execute().data
            )
        except Exception:
            place = []
        if not place:
            raise HTTPException(status_code=400, detail="Unknown place")
        place_name = place[0]["name"]

    errand = (
        supabase.table("errands")
        .insert({
            "user_id": user_id,
            "place_id": body.place_id,
            "place_name": place_name,
            "shop_mode": body.shop_mode,
            "budget": body.budget,
            "delivery_fee": fees["delivery_fee"],
            "service_fee": fees["service_fee"],
            "amount_held": amount_held,
            "currency": CURRENCY,
            "note": (body.note or "").strip() or None,
            "delivery_label": body.delivery_label,
            "delivery_address": body.delivery_address.strip(),
            "status": "awaiting_payment",
        })
        .execute()
        .data[0]
    )

    try:
        supabase.table("errand_items").insert([
            {
                "errand_id": errand["id"],
                "name": it.name.strip(),
                "note": (it.note or "").strip() or None,
                "quantity": it.quantity,
                "sort_order": i,
            }
            for i, it in enumerate(body.items)
        ]).execute()
    except Exception:
        supabase.table("errands").delete().eq("id", errand["id"]).execute()
        raise HTTPException(status_code=500, detail="Could not save your list")

    return {
        "id": errand["id"],
        "status": errand["status"],
        "amount_held": amount_held,
        "currency": CURRENCY,
    }


@router.get("/{errand_id}")
def get_errand(errand_id: str, user_id: str = Depends(get_current_user_id)):
    try:
        rows = (
            supabase.table("errands").select("*, errand_items(*)")
            .eq("id", errand_id).eq("user_id", user_id).limit(1).execute().data
        )
    except Exception:
        rows = []
    if not rows:
        raise HTTPException(status_code=404, detail="Errand not found")
    return rows[0]

@router.post("/{errand_id}/cancel")
def cancel_errand(errand_id: str, user_id: str = Depends(get_current_user_id)):
    rows = (
        supabase.table("errands")
        .update({"status": "cancelled", "cancelled_at": datetime.now(timezone.utc).isoformat()})
        .eq("id", errand_id).eq("user_id", user_id)
        .in_("status", ["awaiting_payment", "searching"])
        .execute().data
    )
    if not rows:
        raise HTTPException(status_code=409, detail="This errand can no longer be cancelled")
    return {"id": errand_id, "status": "cancelled"}

@router.post("/{errand_id}/dev-pay")
def dev_pay(errand_id: str, user_id: str = Depends(get_current_user_id)):
    if os.getenv("ALLOW_DEV_PAY") != "1":
        raise HTTPException(status_code=404, detail="Not found")
    rows = (
        supabase.table("errands")
        .update({"status": "searching", "paid_at": datetime.now(timezone.utc).isoformat()})
        .eq("id", errand_id).eq("user_id", user_id).eq("status", "awaiting_payment")
        .execute().data
    )
    if not rows:
        raise HTTPException(status_code=409, detail="Already paid or not found")
    return {"id": errand_id, "status": "searching"}