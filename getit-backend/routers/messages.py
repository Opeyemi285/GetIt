from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from database import supabase
from routers.auth import get_current_user_id
from utils.ratelimit import hit

router = APIRouter(prefix="/messages", tags=["Messages"])

WAT = timezone(timedelta(hours=1))  # Nigeria has no daylight saving


def _clock() -> str:
    return datetime.now(WAT).strftime("%I:%M %p").lstrip("0")


def _owns(conversation_id: str, user_id: str) -> bool:
    try:
        rows = (
            supabase.table("conversations").select("id")
            .eq("id", conversation_id).eq("user_id", user_id).execute().data
        )
    except Exception:  # not a valid id
        return False
    return bool(rows)


class SendMessageIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


class MarkReadIn(BaseModel):
    conversation_id: str

# ─── Get all conversations for the current user ───────────────────────────────

@router.get("")
def get_conversations(user_id: str = Depends(get_current_user_id)):
    result = supabase.table("conversations") \
        .select("*") \
        .eq("user_id", user_id) \
        .order("updated_at", desc=True) \
        .execute()

    conversations = []
    for row in (result.data or []):
        conversations.append({
            "id": row["id"],
            "senderName": row["sender_name"],
            "senderPhoto": row.get("sender_photo") or "",
            "lastMessage": row.get("last_message") or "",
            "time": row.get("time") or "",
            "unread": row.get("unread") or 0,
            "isRunner": row.get("is_runner") or False,
        })

    return conversations


# ─── Get messages inside a conversation thread ────────────────────────────────

@router.get("/{conversation_id}")
def get_thread(conversation_id: str, user_id: str = Depends(get_current_user_id)):
    if not _owns(conversation_id, user_id):
        raise HTTPException(status_code=404, detail="Conversation not found")

    result = supabase.table("messages") \
        .select("*") \
        .eq("conversation_id", conversation_id) \
        .order("created_at") \
        .execute()

    return [
        {
            "id": row["id"],
            "text": row["text"],
            "fromMe": row["from_me"],
            "time": row.get("time") or "",
        }
        for row in (result.data or [])
    ]


@router.post("/{conversation_id}")
def send_message(
    conversation_id: str,
    body: SendMessageIn,
    user_id: str = Depends(get_current_user_id),
):
    hit(f"msg:user:{user_id}", 30, 60, "You are sending messages too fast. Please slow down.")

    text = body.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    if not _owns(conversation_id, user_id):
        raise HTTPException(status_code=404, detail="Conversation not found")

    now = _clock()
    row = supabase.table("messages").insert({
        "conversation_id": conversation_id,
        "text": text,
        "from_me": True,
        "time": now,
    }).execute().data[0]

    supabase.table("conversations").update({
        "last_message": text,
        "time": now,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", conversation_id).execute()

    return {"id": row["id"], "text": row["text"], "fromMe": row["from_me"], "time": row["time"]}


@router.patch("/{conversation_id}/read")
def mark_read(conversation_id: str, user_id: str = Depends(get_current_user_id)):
    if not _owns(conversation_id, user_id):
        raise HTTPException(status_code=404, detail="Conversation not found")
    supabase.table("conversations") \
        .update({"unread": 0}) \
        .eq("id", conversation_id) \
        .eq("user_id", user_id) \
        .execute()
    return {"ok": True}