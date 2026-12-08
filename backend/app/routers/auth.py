"""Signup, login and the logged-in user's own profile."""
from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from ..auth import CurrentUser, get_current_user
from ..config import get_settings
from ..db import get_db, new_anon_client
from ..schemas import AdminOtpSend, AdminOtpVerify, LoginRequest, ProfileUpdate, StudentSignup

router = APIRouter(prefix="/auth", tags=["Login & Signup"])


@router.post("/signup/student", status_code=201)
def signup_student(body: StudentSignup, db: Client = Depends(get_db)):
    """Anyone can sign up as a student. An email verification link is sent."""
    email = body.email.lower()
    if db.table("profiles").select("id").eq("email", email).limit(1).execute().data:
        raise HTTPException(409, "An account with this email already exists")
    if db.table("profiles").select("id").eq("cnic", body.cnic).limit(1).execute().data:
        raise HTTPException(409, "An account with this CNIC / B-Form already exists")

    try:
        res = new_anon_client().auth.sign_up({
            "email": email,
            "password": body.password,
            "options": {
                "data": {"full_name": body.full_name, "phone": body.phone, "cnic": body.cnic},
                "email_redirect_to": f"{get_settings().frontend_url}/login",
            },
        })
    except Exception as e:  # noqa: BLE001
        raise HTTPException(400, f"Signup failed: {e}")
    if res.user is None:
        raise HTTPException(400, "Signup failed")

    try:
        db.table("student_academics").insert({
            "student_id": res.user.id, **body.academics.model_dump(mode="json"),
        }).execute()
    except Exception as e:  # noqa: BLE001
        db.auth.admin.delete_user(res.user.id)  # undo, so the student can try again
        raise HTTPException(400, f"Could not save academic details: {e}")

    return {"message": "Account created. Please check your email and click the verification link before logging in.",
            "user_id": res.user.id}


@router.post("/login")
def login(body: LoginRequest):
    """Email + password login. Returns the token the frontend sends as 'Authorization: Bearer <token>'."""
    try:
        res = new_anon_client().auth.sign_in_with_password({"email": body.email.lower(), "password": body.password})
    except Exception as e:  # noqa: BLE001
        msg = str(e)
        if "confirm" in msg.lower():
            raise HTTPException(403, "Please verify your email first (check your inbox)")
        raise HTTPException(401, "Wrong email or password")
    return {
        "access_token": res.session.access_token,
        "refresh_token": res.session.refresh_token,
        "expires_in": res.session.expires_in,
        "user_id": res.user.id,
    }


@router.post("/admin/otp/send")
def admin_send_otp(body: AdminOtpSend, db: Client = Depends(get_db)):
    """Admins sign in without a password: Supabase emails them a one-time sign-in link.

    The link opens <frontend>/admin/magic, which finishes the login. If a custom SMTP
    template with {{ .Token }} is set up later, the same email also carries a 6-digit
    code that /auth/admin/otp/verify accepts.
    """
    email = body.email.lower()
    is_admin = db.table("profiles").select("id").eq("email", email).eq("role", "admin").limit(1).execute().data
    if is_admin:
        try:
            new_anon_client(implicit=True).auth.sign_in_with_otp({"email": email, "options": {
                "should_create_user": False,
                "email_redirect_to": f"{get_settings().frontend_url}/admin/magic",
            }})
        except Exception as e:  # noqa: BLE001
            raise HTTPException(429 if "rate" in str(e).lower() else 400, f"Could not send the email: {e}")
    # Same answer either way, so nobody can find out which emails are admins.
    return {"message": "If this email belongs to an admin, a sign-in link has been sent. Open your email and click it."}


@router.post("/admin/otp/verify")
def admin_verify_otp(body: AdminOtpVerify, db: Client = Depends(get_db)):
    try:
        res = new_anon_client().auth.verify_otp({"email": body.email.lower(), "token": body.code, "type": "email"})
    except Exception:  # noqa: BLE001
        raise HTTPException(401, "Wrong or expired code")
    if not res.session or not res.user:
        raise HTTPException(401, "Wrong or expired code")
    prof = db.table("profiles").select("role").eq("id", res.user.id).limit(1).execute().data
    if not prof or prof[0]["role"] != "admin":
        raise HTTPException(403, "This account is not an admin")
    return {"access_token": res.session.access_token, "refresh_token": res.session.refresh_token,
            "expires_in": res.session.expires_in, "user_id": res.user.id}


@router.post("/forgot-password")
def forgot_password(body: dict):
    email = str(body.get("email", "")).lower()
    if email:
        try:
            new_anon_client().auth.reset_password_for_email(
                email, {"redirect_to": f"{get_settings().frontend_url}/reset-password"})
        except Exception:  # noqa: BLE001
            pass  # never reveal whether the email exists
    return {"message": "If this email has an account, a reset link has been sent."}


@router.get("/me")
def me(user: CurrentUser = Depends(get_current_user), db: Client = Depends(get_db)):
    profile = db.table("profiles").select("*").eq("id", user.id).single().execute().data
    academics = db.table("student_academics").select("*").eq("student_id", user.id).limit(1).execute().data
    return {"profile": profile, "academics": academics[0] if academics else None}


@router.patch("/me")
def update_me(body: ProfileUpdate, user: CurrentUser = Depends(get_current_user), db: Client = Depends(get_db)):
    changes = body.model_dump(exclude_none=True)
    if not changes:
        raise HTTPException(400, "Nothing to update")
    return db.table("profiles").update(changes).eq("id", user.id).execute().data[0]
