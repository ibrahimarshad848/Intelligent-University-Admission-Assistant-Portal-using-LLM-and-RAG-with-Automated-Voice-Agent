"""Admin screens: dashboard, applications, catalogue editing, RAG data, AI settings, admins."""
import os
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, create_model
from supabase import Client

from ..auth import CurrentUser, require_admin
from ..config import get_settings
from ..db import get_db
from ..schemas import (AdminInvite, AiSettingsUpdate, AiTestRequest, ApplicationReview, ApplicationStatus,
                       DeadlineIn, FeeIn, ProgramIn, RagUrlSource, RequiredDocumentIn, ScholarshipIn)
from ..ratelimit import limit
from ..services import calls, mailer, rag
from ..services.eligibility import check_program
from ..services.text_extract import check_public_url

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(require_admin)])


def _ingest(background: BackgroundTasks, db: Client, source_id: str) -> None:
    """Read and index a RAG source. On a normal server this runs after the answer is sent.
    On Vercel (serverless) the function may stop right after answering, so it runs first."""
    if os.getenv("VERCEL"):
        rag.ingest_source(db, source_id)
    else:
        background.add_task(rag.ingest_source, db, source_id)


def _count(db: Client, table: str, **eq) -> int:
    q = db.table(table).select("id", count="exact").limit(1)
    for k, v in eq.items():
        q = q.eq(k, v)
    return q.execute().count or 0


# ---------------------------------------------------------------- dashboard
@router.get("/dashboard")
def dashboard(db: Client = Depends(get_db)):
    return {
        "students": _count(db, "profiles", role="student"),
        "applications": _count(db, "applications"),
        "pending": _count(db, "applications", status="pending"),
        "under_review": _count(db, "applications", status="under_review"),
        "approved": _count(db, "applications", status="approved"),
        "rejected": _count(db, "applications", status="rejected"),
        "programs": _count(db, "programs", is_active=True),
        "rag_sources_ready": _count(db, "rag_sources", status="ready"),
        "calls": _count(db, "call_logs"),
    }


@router.get("/system-status")
def system_status(db: Client = Depends(get_db)):
    """Real, cheap checks (no paid or slow external calls)."""
    s = get_settings()
    try:
        ready = _count(db, "rag_sources", status="ready")
        failed = _count(db, "rag_sources", status="failed")
        db_ok = True
    except Exception:  # noqa: BLE001
        ready = failed = 0
        db_ok = False
    return [
        {"label": "Database", "ok": db_ok, "detail": "Connected" if db_ok else "Not reachable"},
        {"label": "AI Engine (Gemini)", "ok": bool(s.gemini_api_key),
         "detail": "Key set" if s.gemini_api_key else "Key missing"},
        {"label": "Knowledge Base", "ok": ready > 0 and failed == 0,
         "detail": f"{ready} ready" + (f", {failed} failed" if failed else "") if ready or failed else "No sources"},
        {"label": "Voice Agent (Retell)", "ok": bool(s.retell_api_key and s.retell_agent_id),
         "detail": "Configured" if s.retell_api_key and s.retell_agent_id else "Not configured"},
        {"label": "Email (SMTP)", "ok": mailer.configured(),
         "detail": f"Sending from {s.smtp_user}" if mailer.configured() else "Not set: only 2 emails/hour"},
    ]


@router.get("/top-questions")
def top_questions(limit: int = 5, db: Client = Depends(get_db)):
    """Most asked student questions (from the latest 500 chat messages)."""
    rows = db.table("chat_history").select("content").eq("role", "user") \
        .order("created_at", desc=True).limit(500).execute().data
    counts: dict[str, tuple[int, str]] = {}
    for r in rows:
        text = " ".join(r["content"].split())
        key = text.lower().rstrip("?.! ")
        n, first = counts.get(key, (0, text))
        counts[key] = (n + 1, first)
    top = sorted(counts.values(), key=lambda x: -x[0])[:max(1, min(limit, 20))]
    return [{"question": q, "count": n} for n, q in top]


@router.get("/students")
def students(q: str | None = None, db: Client = Depends(get_db)):
    query = db.table("profiles").select("id,full_name,email,phone,cnic,created_at,academics:student_academics(*)") \
        .eq("role", "student").order("created_at", desc=True)
    safe = "".join(ch for ch in (q or "") if ch.isalnum() or ch in " @.+-_")[:60].strip()
    if safe:
        query = query.or_(f"full_name.ilike.%{safe}%,email.ilike.%{safe}%,cnic.ilike.%{safe}%")
    return query.limit(500).execute().data


# ---------------------------------------------------------------- applications
@router.get("/applications")
def applications(status: ApplicationStatus | None = None, program_id: UUID | None = None,
                 db: Client = Depends(get_db)):
    query = db.table("applications").select(
        "*, student:profiles!applications_student_id_fkey(id,full_name,email,phone,cnic,"
        "academics:student_academics(highest_education,inter_group,inter_percentage,matric_percentage)),"
        " program:programs(id,name,department,min_percentage,allowed_groups,is_active),"
        " documents:uploaded_documents(*)"
    ).order("created_at", desc=True)
    if status:
        query = query.eq("status", status.value)
    if program_id:
        query = query.eq("program_id", str(program_id))
    rows = query.limit(500).execute().data
    required = db.table("required_documents").select("program_id").eq("is_mandatory", True).execute().data
    for r in rows:
        # The same check the student saw, re-run on today's criteria, so the reviewer sees if the marks match.
        student = r.get("student") or {}
        acad = student.get("academics")
        acad = (acad[0] if acad else None) if isinstance(acad, list) else acad
        r["eligibility"] = check_program(acad, r["program"]) if acad and r.get("program") else None
        pid = (r.get("program") or {}).get("id")
        r["required_documents"] = sum(1 for d in required if d["program_id"] in (None, pid))
    return rows


@router.patch("/applications/{application_id}")
def review_application(application_id: UUID, body: ApplicationReview,
                       admin: CurrentUser = Depends(require_admin), db: Client = Depends(get_db)):
    rows = db.table("applications").update({
        "status": body.status.value, "admin_remarks": body.admin_remarks,
        "reviewed_by": admin.id, "reviewed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", str(application_id)).execute().data
    if not rows:
        raise HTTPException(404, "Application not found")
    row = rows[0]
    # Tell the student by email (approved / rejected / under review). Never blocks the review itself.
    if body.status.value != "pending" and mailer.configured():
        try:
            info = db.table("applications").select("program:programs(name),student:profiles!applications_student_id_fkey"
                                                    "(full_name,email)").eq("id", str(application_id)).limit(1) \
                .execute().data
            st = (info[0].get("student") if info else None) or {}
            if st.get("email"):
                prog = ((info[0].get("program") or {}).get("name")) or "your program"
                subject, html = mailer.decision(st.get("full_name") or "", prog, body.status.value, body.admin_remarks,
                                                f"{get_settings().frontend_url}/student/applications")
                row["email_sent"] = mailer.send(db, st["email"], subject, html, "decision")
        except Exception:  # noqa: BLE001
            row["email_sent"] = False
    return row


@router.get("/documents/{document_id}/link")
def document_link(document_id: UUID, db: Client = Depends(get_db)):
    """A link that opens the student's uploaded file for 10 minutes."""
    rows = db.table("uploaded_documents").select("file_path").eq("id", str(document_id)).limit(1).execute().data
    if not rows:
        raise HTTPException(404, "Document not found")
    res = db.storage.from_("student-documents").create_signed_url(rows[0]["file_path"], 600)
    return {"url": res.get("signedURL") or res.get("signedUrl")}


# ---------------------------------------------------------------- catalogue editing
def _partial(model: type[BaseModel]) -> type[BaseModel]:
    """Same fields as `model`, but all optional (for PATCH)."""
    fields = {name: (f.annotation | None, None) for name, f in model.model_fields.items()}
    return create_model(f"{model.__name__}Update", **fields)


def _crud(path: str, table: str, model: type[BaseModel]):
    patch_model = _partial(model)

    @router.get(f"/{path}", name=f"list_{table}")
    def list_all(db: Client = Depends(get_db)):
        """Everything, inactive and past rows included, for the admin editor."""
        return db.table(table).select("*").order("created_at", desc=True).limit(1000).execute().data

    @router.post(f"/{path}", status_code=201, name=f"create_{table}")
    def create(body: model, db: Client = Depends(get_db)):  # type: ignore[valid-type]
        return db.table(table).insert(body.model_dump(mode="json")).execute().data[0]

    @router.patch(f"/{path}/{{item_id}}", name=f"update_{table}")
    def update(item_id: UUID, body: patch_model, db: Client = Depends(get_db)):  # type: ignore[valid-type]
        rows = db.table(table).update(body.model_dump(mode="json", exclude_unset=True)) \
            .eq("id", str(item_id)).execute().data
        if not rows:
            raise HTTPException(404, "Not found")
        return rows[0]

    @router.delete(f"/{path}/{{item_id}}", status_code=204, name=f"delete_{table}")
    def delete(item_id: UUID, db: Client = Depends(get_db)):
        db.table(table).delete().eq("id", str(item_id)).execute()


_crud("programs", "programs", ProgramIn)
_crud("fees", "fee_structure", FeeIn)
_crud("scholarships", "scholarships", ScholarshipIn)
_crud("deadlines", "deadlines", DeadlineIn)
_crud("required-documents", "required_documents", RequiredDocumentIn)


# ---------------------------------------------------------------- RAG data sources
@router.get("/rag/sources")
def rag_sources(db: Client = Depends(get_db)):
    return db.table("rag_sources").select("*").order("created_at", desc=True).execute().data


@router.post("/rag/sources/file", status_code=201)
def add_rag_file(background: BackgroundTasks, file: UploadFile = File(...), title: str | None = Form(None),
                 admin: CurrentUser = Depends(require_admin), db: Client = Depends(get_db)):
    name = file.filename or "file"
    if not name.lower().endswith((".pdf", ".txt", ".md", ".docx")):
        raise HTTPException(400, "Only PDF, Word (.docx), .txt or .md files")
    data = file.file.read(get_settings().max_rag_file_mb * 1024 * 1024 + 1)
    if len(data) > get_settings().max_rag_file_mb * 1024 * 1024:
        raise HTTPException(400, f"File is larger than {get_settings().max_rag_file_mb} MB")
    path = rag.storage_path("sources", name)
    db.storage.from_(rag.RAG_BUCKET).upload(path, data, {"content-type": file.content_type or "application/octet-stream"})
    row = db.table("rag_sources").insert({"title": title or name, "source_type": "file",
                                          "file_path": path, "uploaded_by": admin.id}).execute().data[0]
    _ingest(background, db, row["id"])
    return row


@router.post("/rag/sources/url", status_code=201)
def add_rag_url(body: RagUrlSource, background: BackgroundTasks,
                admin: CurrentUser = Depends(require_admin), db: Client = Depends(get_db)):
    check_public_url(body.url)
    row = db.table("rag_sources").insert({"title": body.title, "source_type": "url",
                                          "url": body.url, "uploaded_by": admin.id}).execute().data[0]
    _ingest(background, db, row["id"])
    return row


@router.post("/rag/sources/{source_id}/reprocess")
def reprocess(source_id: UUID, background: BackgroundTasks, db: Client = Depends(get_db)):
    _ingest(background, db, str(source_id))
    return {"message": "Processing started"}


@router.delete("/rag/sources/{source_id}", status_code=204)
def delete_source(source_id: UUID, db: Client = Depends(get_db)):
    rows = db.table("rag_sources").select("file_path").eq("id", str(source_id)).limit(1).execute().data
    if rows and rows[0].get("file_path"):
        db.storage.from_(rag.RAG_BUCKET).remove([rows[0]["file_path"]])
    db.table("rag_sources").delete().eq("id", str(source_id)).execute()


# ---------------------------------------------------------------- AI management
@router.get("/ai-settings")
def ai_settings(db: Client = Depends(get_db)):
    return rag.get_ai_settings(db, max_age=0)


@router.patch("/ai-settings")
def update_ai_settings(body: AiSettingsUpdate, admin: CurrentUser = Depends(require_admin),
                       db: Client = Depends(get_db)):
    changes = body.model_dump(exclude_none=True)
    if not changes:
        raise HTTPException(400, "Nothing to update")
    rag._settings_cache.clear()
    return db.table("ai_settings").update({**changes, "updated_by": admin.id}).eq("id", 1).execute().data[0]


@router.post("/ai-settings/test")
def test_ai(body: AiTestRequest, admin: CurrentUser = Depends(require_admin), db: Client = Depends(get_db)):
    limit(db, f"ai-test:{admin.id}", 20, 60, "Too many test questions. Please wait a minute.")
    return rag.answer(db, body.question)


# ---------------------------------------------------------------- admins & logs
@router.post("/invite", status_code=201)
def invite_admin(body: AdminInvite, db: Client = Depends(get_db)):
    """Sends an invite email. The new person becomes an admin after accepting it."""
    email = body.email.lower()
    domain = get_settings().admin_email_domain.strip().lstrip("@").lower()
    if domain and not email.endswith("@" + domain):
        raise HTTPException(400, f"Admin email must end with @{domain}")
    existing = db.table("profiles").select("id").eq("email", email).limit(1).execute().data
    if existing:
        user_id = existing[0]["id"]
    elif mailer.configured():
        try:
            res = db.auth.admin.generate_link({"type": "invite", "email": email, "options": {
                "data": {"full_name": body.full_name or ""},
                "redirect_to": f"{get_settings().frontend_url}/set-password"}})
        except Exception as e:  # noqa: BLE001
            raise HTTPException(400, f"Invite failed: {e}")
        subject, html = mailer.invite(body.full_name or "", res.properties.action_link)
        if not mailer.send(db, email, subject, html, "invite"):
            db.table("profiles").update({"role": "admin"}).eq("id", res.user.id).execute()
            return {"message": f"{email} is now an admin, but the invite email failed. Use 'Retry failed emails' "
                               "in Communication Logs.", "user_id": res.user.id}
        user_id = res.user.id
    else:
        try:
            res = db.auth.admin.invite_user_by_email(email, {
                "data": {"full_name": body.full_name or ""},
                "redirect_to": f"{get_settings().frontend_url}/set-password",
            })
        except Exception as e:  # noqa: BLE001
            raise HTTPException(400, f"Invite failed: {e}")
        user_id = res.user.id
    db.table("profiles").update({"role": "admin"}).eq("id", user_id).execute()
    return {"message": f"{email} is now an admin" + ("" if existing else " (invite email sent)"), "user_id": user_id}


@router.get("/admins")
def admins(db: Client = Depends(get_db)):
    return db.table("profiles").select("id,full_name,email,created_at").eq("role", "admin").execute().data


@router.get("/email-logs")
def email_logs(db: Client = Depends(get_db)):
    """Emails the portal sent (or tried to send), newest first."""
    return db.table("email_outbox").select("id,to_email,subject,kind,status,attempts,last_error,sent_at,created_at") \
        .order("created_at", desc=True).limit(300).execute().data


@router.post("/email-logs/retry")
def retry_emails(db: Client = Depends(get_db)):
    if not mailer.configured():
        raise HTTPException(400, "Email is not set up yet: add SMTP_USER and SMTP_PASSWORD in the backend settings.")
    return mailer.retry_failed(db)


@router.get("/call-logs")
def call_logs(db: Client = Depends(get_db)):
    """All calls made by the calling agent (by admins and by students), newest first, with transcripts."""
    def load():
        return db.table("call_logs").select("*, student:profiles!call_logs_student_id_fkey(id,full_name,email,phone)") \
            .order("created_at", desc=True).limit(500).execute().data
    rows = load()
    if calls.sync_unfinished(db, rows):
        rows = load()
    return rows
