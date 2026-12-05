"""Supabase clients.

- service client: uses the secret service_role key, bypasses row level security.
  The backend checks the user's role itself before using it.
- anon client: a fresh client per call, used for sign up / sign in so that one
  user's session never leaks into the shared service client.
"""
from functools import lru_cache

from fastapi import HTTPException
from supabase import Client, create_client

from .config import get_settings


@lru_cache
def get_service_client() -> Client:
    s = get_settings()
    if not s.supabase_url or not s.supabase_service_role_key:
        raise HTTPException(500, "Supabase is not configured. Fill SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env")
    return create_client(s.supabase_url, s.supabase_service_role_key)


def new_anon_client() -> Client:
    s = get_settings()
    if not s.supabase_url or not s.supabase_anon_key:
        raise HTTPException(500, "Supabase is not configured. Fill SUPABASE_URL and SUPABASE_ANON_KEY in .env")
    return create_client(s.supabase_url, s.supabase_anon_key)


def get_db() -> Client:
    """FastAPI dependency (tests replace it with a fake)."""
    return get_service_client()
