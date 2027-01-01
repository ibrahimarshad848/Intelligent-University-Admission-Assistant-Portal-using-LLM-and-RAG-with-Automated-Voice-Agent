"""Signup, login and the logged-in user's own profile."""
from fastapi import APIRouter, Depends, HTTPException, Request
from supabase import Client

from ..auth import CurrentUser, get_current_user
from ..config import get_settings
from ..db import get_db, new_anon_client
from ..ratelimit import client_ip, limit
from ..services import mailer, passwords
from ..schemas import (Academics, AdminOtpSend, AdminOtpVerify, EmailOnly, LoginRequest, ProfileUpdate, RefreshRequest,
                       SetPasswordRequest, StudentSignup)

router = APIRouter(prefix="/auth", tags=["Login & Signup"])


def make_link(db: Client, kind: str, email: str, redirect_to: str, password: str | None = None,
              data: dict | None = None):
    """Asks Supabase for a sign-up / sign-in / invite / reset link WITHOUT Supabase sending an email.
    We send it ourselves through SMTP (see services/mailer.py), so the 2-emails-per-hour limit does not apply."""
    params: dict = {"type": kind, "email": email, "options": {"redirect_to": redirect_to}}
    if password:
        params["password"] = password
    if data:
        params["options"]["data"] = data
    return db.auth.admin.generate_link(params)


def _email_confirmed(db: Client, email: str) -> bool | None:
    """None = no such user."""
    rows = db.table("profiles").select("id").eq("email", email).limit(1).execute().data
    if not rows:
        return None
    u = db.auth.admin.get_user_by_id(rows[0]["id"]).user
    return bool(u and u.email_confirmed_at)


@router.post("/signup/student", status_code=201)
def signup_student(body: StudentSignup, request: Request, db: Client = Depends(get_db)):
    """Anyone can sign up as a student. An email verification link is sent."""
    limit(db, f"signup:{client_ip(request)}", 5, 3600, "Too many sign-ups from this network. Try again in an hour.")
    email = body.email.lower()
    if db.table("profiles").select("id").eq("email", email).limit(1).execute().data:
        raise HTTPException(409, "An account with this email already exists")
    if body.cnic and db.table("profiles").select("id").eq("cnic", body.cnic).limit(1).execute().data:
        raise HTTPException(409, "An account with this CNIC / B-Form already exists")
    passwords.refuse_leaked(body.password)

    verify_to = f"{get_settings().frontend_url}/?verified=1"
    meta = {"full_name": body.full_name, "phone": body.phone or "", "cnic": body.cnic or ""}
    if mailer.configured():
        try:
            res = make_link(db, "signup", email, verify_to, password=body.password, data=meta)
        except Exception as e:  # noqa: BLE001
            raise HTTPException(400, f"Signup failed: {e}")
        subject, html = mailer.verify_email(body.full_name, res.properties.action_link)
        mailer.send(db, email, subject, html, "verify")
    else:
        try:
            # implicit flow: the email link confirms the account by itself, on any device or browser
            res = new_anon_client(implicit=True).auth.sign_up({
                "email": email, "password": body.password,
                "options": {"data": meta, "email_redirect_to": verify_to},
            })
        except Exception as e:  # noqa: BLE001
            raise HTTPException(400, f"Signup failed: {e}")
    if res.user is None:
        raise HTTPException(400, "Signup failed")

    try:
        if body.academics:
            db.table("student_academics").insert({
                "student_id": res.user.id, **body.academics.model_dump(mode="json"),
            }).execute()
    except Exception as e:  # noqa: BLE001
        db.auth.admin.delete_user(res.user.id)  # undo, so the student can try again
        raise HTTPException(400, f"Could not save academic details: {e}")

    return {"message": "Account created. Please check your email and click the verification link before logging in.",
            "user_id": res.user.id}


@router.post("/resend-verification")
def resend_verification(body: EmailOnly, request: Request, db: Client = Depends(get_db)):
    """Sends a fresh verification link (older links stop working once a new one is sent)."""
    email = body.email.lower()
    limit(db, f"resend-ip:{client_ip(request)}", 5, 900, "Too many requests. Please wait 15 minutes.")
    limit(db, f"resend-email:{email}", 3, 3600, "A link was sent recently. Please check your inbox and spam folder.")
    try:
        if mailer.configured():
            if _email_confirmed(db, email) is False:
                # a sign-in link also confirms the email of a not-yet-verified account
                res = make_link(db, "magiclink", email, f"{get_settings().frontend_url}/?verified=1")
                name = (res.user.user_metadata or {}).get("full_name", "") if res.user else ""
                subject, html = mailer.verify_email(name, res.properties.action_link)
                mailer.send(db, email, subject, html, "verify")
        else:
            new_anon_client(implicit=True).auth.resend({
                "type": "signup", "email": email,
                "options": {"email_redirect_to": f"{get_settings().frontend_url}/?verified=1"},
            })
    except Exception:  # noqa: BLE001
        pass  # never reveal whether the email exists or is already verified
    return {"message": "If this account still needs verification, a new link has been sent. Open the newest email."}


@router.post("/login")
def login(body: LoginRequest, request: Request, db: Client = Depends(get_db)):
    """Email + password login. Returns the token the frontend sends as 'Authorization: Bearer <token>'."""
    wait = "Too many login attempts. Please wait 15 minutes and try again."
    limit(db, f"login-ip:{client_ip(request)}", 20, 900, wait)
    limit(db, f"login-email:{body.email.lower()}", 8, 900, wait)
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
def admin_send_otp(body: AdminOtpSend, request: Request, db: Client = Depends(get_db)):
    """Admins sign in without a password: Supabase emails them a one-time sign-in link.

    The link opens <frontend>/admin/magic, which finishes the login. If a custom SMTP
    template with {{ .Token }} is set up later, the same email also carries a 6-digit
    code that /auth/admin/otp/verify accepts.
    """
    email = body.email.lower()
    limit(db, f"otp-ip:{client_ip(request)}", 5, 900, "Too many sign-in emails requested. Please wait 15 minutes.")
    limit(db, f"otp-email:{email}", 3, 900, "Too many sign-in emails requested. Please wait 15 minutes.")
    is_admin = db.table("profiles").select("id").eq("email", email).eq("role", "admin").limit(1).execute().data
    if is_admin and mailer.configured():
        try:
            res = make_link(db, "magiclink", email, f"{get_settings().frontend_url}/admin/magic")
        except Exception as e:  # noqa: BLE001
            raise HTTPException(400, f"Could not make the sign-in link: {e}")
        subject, html = mailer.signin_link(res.properties.action_link, res.properties.email_otp)
        if not mailer.send(db, email, subject, html, "signin"):
            raise HTTPException(502, "The email could not be sent right now. Please try again in a minute.")
    elif is_admin:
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
def admin_verify_otp(body: AdminOtpVerify, request: Request, db: Client = Depends(get_db)):
    limit(db, f"otp-verify:{client_ip(request)}", 10, 900, "Too many attempts. Please wait 15 minutes.")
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
def forgot_password(body: EmailOnly, request: Request, db: Client = Depends(get_db)):
    email = body.email.lower()
    limit(db, f"forgot-ip:{client_ip(request)}", 5, 900, "Too many reset requests. Please wait 15 minutes.")
    limit(db, f"forgot-email:{email}", 3, 3600, "Too many reset requests. Please wait an hour.")
    try:
        if mailer.configured():
            if _email_confirmed(db, email) is not None:
                res = make_link(db, "recovery", email, f"{get_settings().frontend_url}/set-password")
                subject, html = mailer.reset_password(res.properties.action_link)
                mailer.send(db, email, subject, html, "reset")
        else:
            # implicit flow: the link itself carries the token, so /set-password can finish without a stored secret
            new_anon_client(implicit=True).auth.reset_password_for_email(
                email, {"redirect_to": f"{get_settings().frontend_url}/set-password"})
    except Exception:  # noqa: BLE001
        pass  # never reveal whether the email exists
    return {"message": "If this email has an account, a reset link has been sent."}


@router.post("/set-password")
def set_password(body: SetPasswordRequest, request: Request, db: Client = Depends(get_db)):
    """Finishes a password reset or an admin invite: the email link gives the page a token."""
    limit(db, f"setpw:{client_ip(request)}", 10, 900)
    try:
        user = db.auth.get_user(body.access_token).user
    except Exception:  # noqa: BLE001
        user = None
    if user is None:
        raise HTTPException(401, "This link has expired. Please request a new one.")
    passwords.refuse_leaked(body.password)
    db.auth.admin.update_user_by_id(user.id, {"password": body.password})
    return {"message": "Password saved. You can now log in."}


@router.post("/refresh")
def refresh(body: RefreshRequest, request: Request, db: Client = Depends(get_db)):
    """Swaps a refresh token for a new access token, so users are not logged out every hour."""
    limit(db, f"refresh:{client_ip(request)}", 60, 900)
    try:
        res = new_anon_client().auth.refresh_session(body.refresh_token)
    except Exception:  # noqa: BLE001
        raise HTTPException(401, "Please sign in again")
    if not res or not res.session:
        raise HTTPException(401, "Please sign in again")
    return {"access_token": res.session.access_token, "refresh_token": res.session.refresh_token,
            "expires_in": res.session.expires_in}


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
    if changes.get("cnic") and db.table("profiles").select("id").eq("cnic", changes["cnic"]) \
            .neq("id", user.id).limit(1).execute().data:
        raise HTTPException(409, "This CNIC / B-Form is already used by another account")
    return db.table("profiles").update(changes).eq("id", user.id).execute().data[0]


@router.put("/me/academics")
def save_academics(body: Academics, user: CurrentUser = Depends(get_current_user), db: Client = Depends(get_db)):
    """Adds or updates the student's marks, used by the eligibility check.
    Admins always see the current marks next to each application."""
    if user.role != "student":
        raise HTTPException(403, "Only students have academic details")
    row = {"student_id": user.id, **body.model_dump(mode="json")}
    return db.table("student_academics").upsert(row, on_conflict="student_id").execute().data[0]
