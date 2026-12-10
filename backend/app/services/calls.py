"""Automated Calls (demo): Retell AI voice agent over a browser "web call".

Flow:
1. Admin picks a student and presses Call -> backend creates a call_logs row and asks Retell for a web call.
2. The frontend starts the call with the returned access_token (retell-client-js-sdk).
3. During the call the agent can ask our RAG for answers (/webhooks/retell/knowledge).
4. When the call ends Retell sends the transcript and summary to /webhooks/retell -> saved in call_logs.
"""
import json
from datetime import date, datetime, timezone
from functools import lru_cache
from typing import Any

from fastapi import HTTPException
from retell import Retell
from supabase import Client

from ..config import get_settings


@lru_cache
def _retell() -> Retell:
    key = get_settings().retell_api_key
    if not key:
        raise HTTPException(500, "RETELL_API_KEY is missing in .env")
    return Retell(api_key=key)


def verify_signature(raw_body: bytes, signature: str | None) -> bool:
    """Checks the x-retell-signature header (HMAC made with our Retell API key)."""
    key = get_settings().retell_api_key
    if not signature or not key:
        return False
    try:
        raw = raw_body.decode("utf-8")
        if _retell().verify(raw, api_key=key, signature=signature):
            return True
        compact = json.dumps(json.loads(raw), separators=(",", ":"), ensure_ascii=False)
        return bool(_retell().verify(compact, api_key=key, signature=signature))
    except Exception:  # noqa: BLE001
        return False


def _ms_to_iso(ms: Any) -> str | None:
    if not ms:
        return None
    return datetime.fromtimestamp(int(ms) / 1000, tz=timezone.utc).isoformat()


def student_context(db: Client, student_id: str, application_id: str | None) -> dict[str, str]:
    """Details the agent can speak about, passed as Retell dynamic variables."""
    prof = db.table("profiles").select("id,full_name,phone,role").eq("id", student_id).limit(1).execute().data
    if not prof or prof[0]["role"] != "student":
        raise HTTPException(404, "Student not found")
    q = db.table("applications").select("id,status,admin_remarks,program:programs(name)") \
        .eq("student_id", student_id).order("created_at", desc=True)
    if application_id:
        q = q.eq("id", application_id)
    apps = q.limit(1).execute().data
    app = apps[0] if apps else None
    dl = db.table("deadlines").select("title,event_date").gte("event_date", date.today().isoformat()) \
        .order("event_date").limit(1).execute().data
    return {
        "student_name": prof[0].get("full_name") or "Student",
        "program_name": ((app or {}).get("program") or {}).get("name") or "not applied yet",
        "application_status": (app or {}).get("status", "no application"),
        "admin_remarks": (app or {}).get("admin_remarks") or "",
        "next_deadline": f"{dl[0]['title']} on {dl[0]['event_date']}" if dl else "no upcoming deadline",
        "application_id": (app or {}).get("id", ""),
    }


def _field(obj: Any, name: str) -> Any:
    """Reads a field from the Retell response, also when this SDK version does not know it yet."""
    val = getattr(obj, name, None)
    if val is None:
        val = (getattr(obj, "model_extra", None) or {}).get(name)
    return val


def start_web_call(db: Client, student_id: str, application_id: str | None, purpose: str, admin_id: str,
                   started_by_role: str = "admin") -> dict:
    s = get_settings()
    agent_id = s.retell_agent_id
    if not agent_id:
        raise HTTPException(500, "RETELL_AGENT_ID is missing in .env")
    ctx = student_context(db, student_id, application_id)
    log = db.table("call_logs").insert({
        "student_id": student_id, "application_id": ctx["application_id"] or None,
        "initiated_by": admin_id, "provider": "retell", "purpose": purpose, "status": "queued",
        "started_by_role": started_by_role, "agent_name": s.retell_agent_name,
    }).execute().data[0]
    try:
        call = _retell().call.create_web_call(
            agent_id=agent_id,
            metadata={"call_log_id": log["id"]},
            retell_llm_dynamic_variables={**{k: str(v) for k, v in ctx.items()}, "call_purpose": purpose,
                                          "agent_name": s.retell_agent_name},
        )
    except Exception as e:  # noqa: BLE001
        db.table("call_logs").update({"status": "failed", "summary": f"Could not start call: {e}"[:500]}) \
            .eq("id", log["id"]).execute()
        raise HTTPException(502, f"Retell could not start the call: {e}")
    db.table("call_logs").update({"external_call_id": call.call_id}).eq("id", log["id"]).execute()
    # Retell now answers with transport "gateway" + ICE servers. The browser SDK must get these too,
    # otherwise it tries the old LiveKit room and fails with "Error starting call".
    ice = _field(call, "ice_servers") or []
    ice = [i.model_dump(exclude_none=True) if hasattr(i, "model_dump") else i for i in ice]
    return {
        "call_log_id": log["id"], "call_id": call.call_id, "access_token": call.access_token,
        "transport": _field(call, "transport"), "ice_servers": ice,
        "agent": {"name": s.retell_agent_name, "role": "Indus University admission assistant",
                  "student_name": ctx["student_name"]},
    }


def handle_event(db: Client, payload: dict[str, Any]) -> None:
    event = payload.get("event")
    call = payload.get("call") or {}
    call_id = call.get("call_id")
    if not call_id:
        return
    changes: dict[str, Any] = {}
    if event == "call_started":
        changes = {"status": "in_progress", "started_at": _ms_to_iso(call.get("start_timestamp"))}
    elif event in ("call_ended", "call_analyzed"):
        ok = call.get("call_status") != "error"
        changes = {
            "status": "completed" if ok else "failed",
            "transcript": call.get("transcript"),
            "started_at": _ms_to_iso(call.get("start_timestamp")),
            "ended_at": _ms_to_iso(call.get("end_timestamp")),
            "duration_seconds": round(call["duration_ms"] / 1000) if call.get("duration_ms") else None,
            "recording_url": call.get("recording_url"),
            "disconnection_reason": call.get("disconnection_reason"),
        }
        summary = (call.get("call_analysis") or {}).get("call_summary")
        if summary:
            changes["summary"] = summary
    changes = {k: v for k, v in changes.items() if v is not None}
    if not changes:
        return
    rows = db.table("call_logs").update(changes).eq("external_call_id", call_id).execute().data
    log_id = (call.get("metadata") or {}).get("call_log_id")
    if not rows and log_id:
        db.table("call_logs").update({**changes, "external_call_id": call_id}).eq("id", log_id).execute()


def sync_unfinished(db: Client, rows: list[dict], max_calls: int = 5) -> bool:
    """If Retell's webhook was missed, fetch the result of old unfinished calls directly.
    Returns True when any row changed."""
    if not get_settings().retell_api_key:
        return False
    now = datetime.now(timezone.utc)
    changed = False
    todo = [r for r in rows if r.get("status") in ("queued", "in_progress") and r.get("external_call_id")
            and (now - datetime.fromisoformat(str(r["created_at"]).replace("Z", "+00:00"))).total_seconds() > 120]
    for r in todo[:max_calls]:
        try:
            call = _retell().call.retrieve(r["external_call_id"]).model_dump()
        except Exception:  # noqa: BLE001
            continue
        if call.get("call_status") in ("ended", "error", "not_connected"):
            if call.get("call_status") == "not_connected":
                call["call_status"] = "error"
            handle_event(db, {"event": "call_ended", "call": call})
            changed = True
    return changed
