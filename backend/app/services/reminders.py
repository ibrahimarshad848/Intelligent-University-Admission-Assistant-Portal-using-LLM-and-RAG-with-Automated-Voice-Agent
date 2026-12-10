"""Reminder email to a student who used the AI chat or a voice call and then went quiet.

Runs every 5 minutes (Supabase pg_cron -> GET /cron/reminders). A student gets one reminder per
session: REMINDER_DELAY_MINUTES (default 30) after their last chat message or call, if they have not
applied yet, have not opted out, and did not get a reminder for that same session.
"""
import hashlib
import hmac
import html as _html
from datetime import datetime, timedelta, timezone

from supabase import Client

from ..config import get_settings
from . import mailer

LOOKBACK_DAYS = 3
MIN_GAP_HOURS = 12  # never more than one reminder per student in this time


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _ts(v: str) -> datetime:
    return datetime.fromisoformat(str(v).replace("Z", "+00:00"))


def unsubscribe_token(student_id: str) -> str:
    key = (get_settings().supabase_service_role_key or "dev").encode()
    return hmac.new(key, f"unsub:{student_id}".encode(), hashlib.sha256).hexdigest()[:32]


def unsubscribe_link(student_id: str) -> str:
    base = get_settings().public_api_url.rstrip("/")
    return f"{base}/reminders/unsubscribe?u={student_id}&t={unsubscribe_token(student_id)}"


def template(name: str, topic: str | None, student_id: str) -> tuple[str, str]:
    s = get_settings()
    first = (name or "").split(" ")[0] or "there"
    portal = s.frontend_url
    topic_html = (f'<p style="background:#f1f5f9;border-left:4px solid #1d4ed8;padding:10px 12px;border-radius:6px">'
                  f'You asked about: <i>{_html.escape(topic[:200])}</i></p>') if topic else ""
    body = (
        f'<div style="font-family:Arial,sans-serif;max-width:540px;margin:auto;color:#0f172a">'
        f'<div style="background:#0f2a4a;color:#fff;padding:18px 22px;border-radius:12px 12px 0 0">'
        f'<b style="font-size:18px">Indus University</b><br><span style="font-size:12px;opacity:.8">Admissions Office</span></div>'
        f'<div style="border:1px solid #e2e8f0;border-top:none;padding:22px;border-radius:0 0 12px 12px">'
        f'<p>Assalam o Alaikum {_html.escape(first)},</p>'
        f'<p>Thank you for talking to our admission assistant today. We hope your questions were answered.</p>'
        f'{topic_html}'
        f'<p>Seats are limited, so do not wait too long. You can check your eligibility and apply online in a few minutes.</p>'
        f'<p style="margin:22px 0"><a href="{portal}/student/eligibility" style="background:#1d4ed8;color:#fff;'
        f'padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600">Check eligibility &amp; apply</a></p>'
        f'<p style="font-size:13px">Have more questions? Open the <a href="{portal}/student/chat">AI chat</a> '
        f'or call our voice assistant from your <a href="{portal}/student/dashboard">dashboard</a>.</p>'
        f'<p style="font-size:13px">آپ کے مزید سوالات ہوں تو پورٹل پر AI چیٹ یا وائس اسسٹنٹ سے بات کریں۔</p>'
        f'<hr style="border:none;border-top:1px solid #e2e8f0">'
        f'<p style="font-size:11px;color:#94a3b8">You got this email because you used the Indus University admission '
        f'portal. <a href="{unsubscribe_link(student_id)}" style="color:#94a3b8">Stop these reminders</a>.</p>'
        f'</div></div>')
    return ("Your Indus University admission - next step", body)


def due(db: Client) -> list[dict]:
    """Students whose last chat/call is older than the delay, with what they asked about."""
    s = get_settings()
    now = _now()
    since = (now - timedelta(days=LOOKBACK_DAYS)).isoformat()
    last: dict[str, dict] = {}
    for r in db.table("chat_history").select("student_id,content,created_at").eq("role", "user") \
            .gte("created_at", since).order("created_at", desc=True).limit(2000).execute().data or []:
        if r["student_id"] and r["student_id"] not in last:
            last[r["student_id"]] = {"at": _ts(r["created_at"]), "topic": r["content"]}
    for r in db.table("call_logs").select("student_id,summary,created_at,ended_at").eq("started_by_role", "student") \
            .gte("created_at", since).order("created_at", desc=True).limit(1000).execute().data or []:
        sid = r.get("student_id")
        at = _ts(r.get("ended_at") or r["created_at"])
        if sid and (sid not in last or at > last[sid]["at"]):
            last[sid] = {"at": at, "topic": r.get("summary") or "your voice call with our admission assistant"}
    cutoff = now - timedelta(minutes=s.reminder_delay_minutes)
    return [{"student_id": k, **v} for k, v in last.items() if v["at"] <= cutoff]


def run(db: Client, max_send: int = 20) -> dict:
    if not mailer.configured():
        return {"checked": 0, "sent": 0, "note": "email not configured"}
    now = _now()
    sent = checked = 0
    for c in due(db):
        if sent >= max_send:
            break
        checked += 1
        sid = c["student_id"]
        prev = db.table("student_reminders").select("activity_at,sent_at").eq("student_id", sid) \
            .order("sent_at", desc=True).limit(1).execute().data
        if prev and (_ts(prev[0]["activity_at"]) >= c["at"] or
                     _ts(prev[0]["sent_at"]) > now - timedelta(hours=MIN_GAP_HOURS)):
            continue  # already reminded for this session, or too recently
        if db.table("applications").select("id").eq("student_id", sid).limit(1).execute().data:
            continue  # already applied
        prof = db.table("profiles").select("full_name,email,role,email_reminders").eq("id", sid).limit(1) \
            .execute().data
        if not prof or prof[0]["role"] != "student" or not prof[0].get("email") or \
                prof[0].get("email_reminders") is False:
            continue
        subject, body = template(prof[0].get("full_name") or "", c["topic"], sid)
        ok = mailer.send(db, prof[0]["email"], subject, body, "reminder")
        db.table("student_reminders").insert({"student_id": sid, "activity_at": c["at"].isoformat(),
                                              "topic": (c["topic"] or "")[:300]}).execute()
        sent += 1 if ok else 0
    return {"checked": checked, "sent": sent}
