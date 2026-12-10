"""Automated Calls: admin starts a demo web call; Retell sends results back here."""
import json
from uuid import UUID

from enum import Enum

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel
from supabase import Client

from ..auth import CurrentUser, require_admin, require_student
from ..db import get_db
from ..ratelimit import limit
from ..services import calls, rag

router = APIRouter(tags=["Automated Calls"])


class CallPurpose(str, Enum):
    application_status = "application_status"
    deadline_reminder = "deadline_reminder"
    general_help = "general_help"


class CallLanguage(str, Enum):
    urdu = "ur"
    english = "en"


class WebCallRequest(BaseModel):
    student_id: UUID
    application_id: UUID | None = None
    purpose: CallPurpose = CallPurpose.application_status
    language: CallLanguage = CallLanguage.english


class StudentCallRequest(BaseModel):
    language: CallLanguage = CallLanguage.english


@router.post("/admin/calls/web-call", status_code=201)
def start_web_call(body: WebCallRequest, admin: CurrentUser = Depends(require_admin), db: Client = Depends(get_db)):
    """Returns an access_token. The frontend passes it to RetellWebClient.startCall()."""
    limit(db, f"webcall:{admin.id}", 15, 3600, "Too many calls this hour (protects the free call credit).")
    return calls.start_web_call(db, str(body.student_id),
                                str(body.application_id) if body.application_id else None,
                                body.purpose.value, admin.id, language=body.language.value)


@router.post("/student/voice-call", status_code=201)
def student_voice_call(body: StudentCallRequest | None = None, user: CurrentUser = Depends(require_student),
                       db: Client = Depends(get_db)):
    """A student talks to the AI voice agent from the browser (web call, free Retell credit)."""
    limit(db, f"student-call-h:{user.id}", 10, 3600,
          "You have reached the limit of 10 calls this hour. Please try again after a while, or use the AI chat.")
    limit(db, f"student-call-d:{user.id}", 25, 86400, "Daily voice call limit reached. Please use the AI chat or try tomorrow.")
    lang = (body or StudentCallRequest()).language.value
    return calls.start_web_call(db, user.id, None, CallPurpose.general_help.value, user.id, "student", language=lang)


@router.post("/webhooks/retell", status_code=204)
async def retell_webhook(request: Request, x_retell_signature: str | None = Header(None),
                         db: Client = Depends(get_db)):
    raw = await request.body()
    if not calls.verify_signature(raw, x_retell_signature):
        raise HTTPException(401, "Bad signature")
    calls.handle_event(db, json.loads(raw))


@router.post("/webhooks/retell/knowledge")
async def retell_knowledge(request: Request, x_retell_signature: str | None = Header(None),
                           db: Client = Depends(get_db)):
    """Custom function for the Retell agent: answers a question from Indus University data (RAG)."""
    raw = await request.body()
    if not calls.verify_signature(raw, x_retell_signature):
        raise HTTPException(401, "Bad signature")
    args = (json.loads(raw).get("args") or {})
    question = str(args.get("question", "")).strip()
    if not question:
        return {"answer": "Please ask a question."}
    question = question[:1000]
    return {"answer": rag.answer(db, question, voice=True)["answer"]}
