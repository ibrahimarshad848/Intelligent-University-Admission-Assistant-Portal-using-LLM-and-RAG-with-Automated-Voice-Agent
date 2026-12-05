"""Login checks: who is calling, and are they a student or an admin."""
from dataclasses import dataclass

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client

from .db import get_db

bearer = HTTPBearer(auto_error=False)


@dataclass
class CurrentUser:
    id: str
    email: str
    role: str  # 'student' or 'admin'
    full_name: str | None = None

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Client = Depends(get_db),
) -> CurrentUser:
    if creds is None:
        raise HTTPException(401, "Login required")
    try:
        res = db.auth.get_user(creds.credentials)
    except Exception:
        raise HTTPException(401, "Invalid or expired login, please sign in again")
    user = getattr(res, "user", None)
    if user is None:
        raise HTTPException(401, "Invalid or expired login, please sign in again")
    rows = db.table("profiles").select("id,email,role,full_name").eq("id", user.id).limit(1).execute().data
    if not rows:
        raise HTTPException(403, "Profile not found")
    p = rows[0]
    return CurrentUser(id=p["id"], email=p["email"], role=p["role"], full_name=p.get("full_name"))


def require_student(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    if user.role != "student":
        raise HTTPException(403, "Only students can do this")
    return user


def require_admin(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    if not user.is_admin:
        raise HTTPException(403, "Admins only")
    return user
