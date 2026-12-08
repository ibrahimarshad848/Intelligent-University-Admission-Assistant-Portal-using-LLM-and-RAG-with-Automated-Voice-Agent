"""Automated Calls: admin starts a demo web call; Retell sends results back here."""
import json
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field
from supabase import Client

from ..auth import CurrentUser, require_admin
from ..db import get_db
from ..services import calls, rag

router = APIRouter(tags=["Automated Calls"])


class WebCallRequest(BaseModel):
    student_id: UUID
    application_id: UUID | None = None
    purpose: str = Field(default="application_status",
                         description="application_status, deadline_reminder or general_help")


@router.post("/admin/calls/web-call", status_code=201)
def start_web_call(body: WebCallRequest, admin: CurrentUser = Depends(require_admin), db: Client = Depends(get_db)):
    """Returns an access_token. The frontend passes it to RetellWebClient.startCall()."""
    return calls.start_web_call(db, str(body.student_id),
                                str(body.application_id) if body.application_id else None,
                                body.purpose, admin.id)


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
    return {"answer": rag.answer(db, question)["answer"]}
