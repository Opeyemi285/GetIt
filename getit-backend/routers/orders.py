from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from database import supabase
from routers.auth import get_current_user_id
from utils.ratelimit import hit

router = APIRouter(prefix="/orders", tags=["Orders"])


class OrderItemIn(BaseModel):
    product_id: str
    qty: int = Field(ge=1, le=99)
    unit: Optional[str] = Field(default=None, max_length=40)
    # name, price and image_url sent by the app are ignored on purpose:
    # the server always uses the values stored in the products table


class OrderCreate(BaseModel):
    store_id: str
    items: List[OrderItemIn] = Field(min_length=1, max_length=50)
    delivery_address: Optional[str] = Field(default=None, max_length=300)
    delivery_notes: Optional[str] = Field(default=None, max_length=500)
    payment_method: Optional[str] = Field(default=None, max_length=20)


@router.post("")
def create_order(order: OrderCreate, user_id: str = Depends(get_current_user_id)):
    hit(f"order:user:{user_id}", 20, 3600)

    ids = list({i.product_id.strip() for i in order.items})
    try:
        rows = (
            supabase.table("products")
            .select("id, name, price, image_url, store_id")
            .in_("id", ids).execute().data or []
        )
    except Exception:
        raise HTTPException(status_code=400, detail="One or more items are invalid")
    products = {str(r["id"]).lower(): r for r in rows}

    store_id = order.store_id.strip()
    lines = []
    total = Decimal("0")
    for item in order.items:
        p = products.get(item.product_id.strip().lower())
        if (
            not p
            or p.get("price") is None
            or str(p.get("store_id") or "").lower() != store_id.lower()
        ):
            raise HTTPException(status_code=400, detail="One or more items are not available from this store")
        price = Decimal(str(p["price"]))
        total += price * item.qty
        lines.append({
            "product_id": p["id"],
            "name": p["name"],
            "qty": item.qty,
            "unit": item.unit,
            "price": float(price),
            "image_url": p.get("image_url"),
        })

    new_order = supabase.table("orders").insert({
        "user_id": user_id,
        "store_id": store_id,
        "status": "In Progress",
        "total": float(total),
    }).execute().data[0]

    try:
        supabase.table("order_items").insert(
            [{**line, "order_id": new_order["id"]} for line in lines]
        ).execute()
    except Exception:
        supabase.table("orders").delete().eq("id", new_order["id"]).execute()
        raise HTTPException(status_code=500, detail="Could not save your order")

    return {"id": new_order["id"], "status": "In Progress", "total": float(total)}

@router.get("")
def get_orders(user_id: str = Depends(get_current_user_id)):
    orders_result = supabase.table("orders") \
        .select("id, status, total, created_at, stores(name, image_url), order_items(*)") \
        .eq("user_id", user_id) \
        .order("created_at", desc=True) \
        .execute()

    orders = []
    for o in (orders_result.data or []):
        store = o.get("stores") or {}
        orders.append({
            "id": o["id"],
            "storeName": store.get("name", ""),
            "storeLogo": store.get("image_url", ""),
            "date": o["created_at"],
            "status": o["status"],
            "total": o["total"],
            "items": [
                {
                    "id": item["id"],
                    "name": item["name"],
                    "qty": item["qty"],
                    "unit": item.get("unit", ""),
                    "price": item["price"],
                    "image": item.get("image_url", ""),
                }
                for item in o.get("order_items", [])
            ],
        })

    return orders