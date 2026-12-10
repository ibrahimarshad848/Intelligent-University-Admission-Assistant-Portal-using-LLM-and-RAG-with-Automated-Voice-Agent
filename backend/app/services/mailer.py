"""Sends the portal's emails through a free SMTP account (Gmail App Password: 500 emails a day).

Why: Supabase's built-in mailer allows only 2 emails per hour for the whole project, so after
2-3 emails sign-up links, admin sign-in links and invites silently stop. When SMTP_USER and
SMTP_PASSWORD are set, the backend makes the Supabase links itself (auth.admin.generate_link,
which sends nothing and has no email limit) and mails them here.

Every email is written to public.email_outbox first, then sent (2 quick tries). Failed emails
are retried by /cron/keepalive and by the admin "Retry failed emails" button.
"""
import html as _html
import smtplib
import ssl
import time
from datetime import datetime, timezone
from email.message import EmailMessage
from email.utils import formataddr

from supabase import Client

from ..config import get_settings

MAX_ATTEMPTS = 5


def configured() -> bool:
    s = get_settings()
    return bool(s.smtp_user and s.smtp_password)


def _smtp_send(to: str, subject: str, body_html: str) -> None:
    s = get_settings()
    msg = EmailMessage()
    msg["From"] = formataddr((s.smtp_from_name, s.smtp_user))
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content("Please open this email in an app that shows HTML.")
    msg.add_alternative(body_html, subtype="html")
    password = s.smtp_password.replace(" ", "")  # Gmail shows app passwords in groups of 4
    if s.smtp_port == 465:
        with smtplib.SMTP_SSL(s.smtp_host, s.smtp_port, timeout=15, context=ssl.create_default_context()) as srv:
            srv.login(s.smtp_user, password)
            srv.send_message(msg)
    else:
        with smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=15) as srv:
            srv.starttls(context=ssl.create_default_context())
            srv.login(s.smtp_user, password)
            srv.send_message(msg)


def _try(db: Client, row: dict, tries: int) -> bool:
    attempts = row.get("attempts") or 0
    err = ""
    for i in range(tries):
        attempts += 1
        try:
            _smtp_send(row["to_email"], row["subject"], row["html"])
            db.table("email_outbox").update({"status": "sent", "attempts": attempts, "last_error": None,
                                             "sent_at": datetime.now(timezone.utc).isoformat()}) \
                .eq("id", row["id"]).execute()
            return True
        except Exception as e:  # noqa: BLE001
            err = str(e)[:500]
            if i < tries - 1:
                time.sleep(1.5)
    db.table("email_outbox").update({"status": "failed", "attempts": attempts, "last_error": err}) \
        .eq("id", row["id"]).execute()
    return False


def send(db: Client, to: str, subject: str, body_html: str, kind: str) -> bool:
    """Queues the email and tries to send it now. Returns True when it went out."""
    row = db.table("email_outbox").insert({"to_email": to, "subject": subject, "html": body_html,
                                           "kind": kind, "status": "pending"}).execute().data[0]
    if not configured():
        db.table("email_outbox").update({"status": "failed", "last_error": "SMTP_USER / SMTP_PASSWORD not set"}) \
            .eq("id", row["id"]).execute()
        return False
    return _try(db, row, tries=2)


def retry_failed(db: Client, limit: int = 20) -> dict:
    if not configured():
        return {"retried": 0, "sent": 0}
    rows = db.table("email_outbox").select("*").in_("status", ["failed", "pending"]) \
        .lt("attempts", MAX_ATTEMPTS).order("created_at").limit(limit).execute().data
    sent = sum(1 for r in rows if _try(db, r, tries=1))
    return {"retried": len(rows), "sent": sent}


# ----------------------------------------------------------------------------- templates
def _layout(title: str, text: str, button: str | None = None, link: str | None = None, extra: str = "") -> str:
    btn = (f'<p style="margin:24px 0"><a href="{_html.escape(link)}" style="background:#1d4ed8;color:#fff;'
           f'padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600">{_html.escape(button)}</a></p>'
           f'<p style="font-size:12px;color:#64748b">If the button does not work, copy this link:<br>'
           f'<a href="{_html.escape(link)}">{_html.escape(link)}</a></p>') if button and link else ""
    return (f'<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#0f172a">'
            f'<h2 style="color:#1e3a8a">{_html.escape(title)}</h2><p>{text}</p>{extra}{btn}'
            f'<hr style="border:none;border-top:1px solid #e2e8f0"><p style="font-size:12px;color:#94a3b8">'
            f'Indus University Admission Portal. If you did not ask for this email, you can ignore it.</p></div>')


def verify_email(name: str, link: str) -> tuple[str, str]:
    return ("Verify your email - Indus University Admissions",
            _layout("Welcome to Indus University Admissions",
                    f"Hi {_html.escape(name or 'there')}, please confirm your email to finish creating your account.",
                    "Verify my email", link))


def signin_link(link: str, code: str | None) -> tuple[str, str]:
    extra = (f'<p>Or type this 6-digit code: <b style="font-size:20px;letter-spacing:4px">{_html.escape(code)}</b></p>'
             if code else "")
    return ("Your admin sign-in link", _layout("Admin sign-in", "Click the button to sign in to the admin dashboard. "
                                               "The link works once and expires in 1 hour.", "Sign in", link, extra))


def invite(name: str, link: str) -> tuple[str, str]:
    return ("You are invited as an admin - Indus University Admissions",
            _layout("Admin invitation", f"Hi {_html.escape(name or 'there')}, you have been added as an admin of the "
                    "Indus University Admission Portal. Click below and choose your password.", "Accept invite", link))


def reset_password(link: str) -> tuple[str, str]:
    return ("Reset your password - Indus University Admissions",
            _layout("Reset your password", "Click below to choose a new password.", "Choose new password", link))


def decision(name: str, program: str, status: str, remarks: str | None, link: str) -> tuple[str, str]:
    words = {"approved": "has been APPROVED. Congratulations!", "rejected": "was not approved this time.",
             "under_review": "is now under review.", "pending": "is pending."}
    text = (f"Hi {_html.escape(name or 'there')}, your application for <b>{_html.escape(program)}</b> "
            f"{words.get(status, 'was updated: ' + _html.escape(status))}")
    extra = f"<p><b>Remarks:</b> {_html.escape(remarks)}</p>" if remarks else ""
    return (f"Application update: {program}", _layout("Your application was updated", text, "Open my applications",
                                                       link, extra))
