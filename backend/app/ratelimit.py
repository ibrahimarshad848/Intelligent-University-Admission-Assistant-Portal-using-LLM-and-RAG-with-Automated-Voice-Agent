"""Rate limits, stored in the database so they hold across all serverless instances.

If the limiter itself fails (for example the database function is missing), the
request is allowed: a broken limiter must not take the whole portal down.
"""
import logging

from fastapi import HTTPException, Request
from supabase import Client

log = logging.getLogger(__name__)


def client_ip(request: Request) -> str:
    for header in ("x-real-ip", "x-vercel-forwarded-for", "x-forwarded-for"):
        value = request.headers.get(header)
        if value:
            return value.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def limit(db: Client, key: str, max_hits: int, window_seconds: int,
          message: str = "Too many requests. Please wait a little and try again.") -> None:
    try:
        ok = db.rpc("hit_rate_limit", {"p_key": key, "p_window_seconds": window_seconds,
                                       "p_max": max_hits}).execute().data
    except Exception:  # noqa: BLE001
        log.warning("rate limiter unavailable for %s", key, exc_info=True)
        return
    if ok is False:
        raise HTTPException(429, message)
