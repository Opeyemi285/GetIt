import logging
import random
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, Request

from database import supabase

log = logging.getLogger("ratelimit")
TABLE = "rate_limit_events"
DEFAULT_MSG = "Too many attempts. Please wait a few minutes and try again."


def client_ip(request: Request) -> str:
    # your Render logs already show real visitor IPs, so this is the visitor's address
    return request.client.host if request.client else "unknown"


def check_limit(key: str, limit: int, window_seconds: int, message: str = DEFAULT_MSG) -> None:
    """Raise 429 if `key` has been recorded `limit` times in the window. Fails open if the table is unreachable."""
    since = (datetime.now(timezone.utc) - timedelta(seconds=window_seconds)).isoformat()
    try:
        res = (
            supabase.table(TABLE).select("id", count="exact")
            .eq("key", key).gte("created_at", since).limit(1).execute()
        )
        used = res.count or 0
    except Exception:
        log.exception("rate limit check failed, allowing the request")
        return
    if used >= limit:
        raise HTTPException(
            status_code=429, detail=message, headers={"Retry-After": str(window_seconds)}
        )


def record_hit(key: str) -> None:
    try:
        supabase.table(TABLE).insert({"key": key}).execute()
        if random.random() < 0.02:  # now and then, clear out old rows
            cutoff = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
            supabase.table(TABLE).delete().lt("created_at", cutoff).execute()
    except Exception:
        log.exception("rate limit record failed")


def hit(key: str, limit: int, window_seconds: int, message: str = DEFAULT_MSG) -> None:
    """Check, then count this request. Blocked requests are not counted."""
    check_limit(key, limit, window_seconds, message)
    record_hit(key)