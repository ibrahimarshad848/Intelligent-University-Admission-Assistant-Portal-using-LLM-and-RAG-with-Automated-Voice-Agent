"""Student screens: dashboard, eligibility, applications, document upload, AI chat."""
from datetime import date
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from supabase import Client

from ..auth import CurrentUser, require_student
from ..config import get_settings
from ..db import get_db
from ..ratelimit import limit
from ..schemas import ApplicationCreate, ChatRequest
from ..services import eligibility, rag

router = APIRouter(prefix="/student", tags=["Student"])
DOCS_BUCKET = "student-documents"
ALLOWED_DOC_TYPES = {"application/pdf", "image/jpeg", "image/png"}


_MAGIC = {"application/pdf": (b"%PDF",), "image/png": (b"\x89PNG\r\n\x1a\n",), "image/jpeg": (b"\xff\xd8\xff",)}


def _looks_like(data: bytes, content_type: str | None) -> bool:
    """The browser's file type can be faked; the first bytes of the file cannot."""
    return any(data.startswith(m) for m in _MAGIC.get(content_type or "", ()))


def _academics(db: Client, user_id: str) -> dict:
    rows = db.table("student_academics").select("*").eq("student_id", user_id).limit(1).execute().data
    if not rows:
        raise HTTPException(400, "Please add your marks in My Profile first")
    return rows[0]


@router.get("/dashboard")
def dashboard(user: CurrentUser = Depends(require_student), db: Client = Depends(get_db)):
    apps = db.table("applications").select("id,status,created_at,program:programs(id,name)") \
        .eq("student_id", user.id).order("created_at", desc=True).execute().data
    deadlines = db.table("deadlines").select("*").gte("event_date", date.today().isoformat()) \
        .order("event_date").limit(5).execute().data
    return {"full_name": user.full_name, "applications": apps, "upcoming_deadlines": deadlines}


@router.get("/eligibility")
def check_eligibility(user: CurrentUser = Depends(require_student), db: Client = Depends(get_db)):
    """Compares the student's marks and group with every open program."""
    academics = _academics(db, user.id)
    programs = db.table("programs").select("*").eq("is_active", True).execute().data
    return {"academics": academics, "results": eligibility.check_all(academics, programs)}


@router.get("/applications")
def my_applications(user: CurrentUser = Depends(require_student), db: Client = Depends(get_db)):
    return db.table("applications").select("*, program:programs(id,name,department), documents:uploaded_documents(*)") \
        .eq("student_id", user.id).order("created_at", desc=True).execute().data


@router.post("/applications", status_code=201)
def apply(body: ApplicationCreate, user: CurrentUser = Depends(require_student), db: Client = Depends(get_db)):
    pid = str(body.program_id)
    progs = db.table("programs").select("*").eq("id", pid).limit(1).execute().data
    if not progs:
        raise HTTPException(404, "Program not found")
    result = eligibility.check_program(_academics(db, user.id), progs[0])
    if not result["eligible"]:
        raise HTTPException(422, {"message": "You are not eligible for this program", "reasons": result["reasons"]})
    if db.table("applications").select("id").eq("student_id", user.id).eq("program_id", pid).limit(1).execute().data:
        raise HTTPException(409, "You have already applied to this program")
    return db.table("applications").insert({"student_id": user.id, "program_id": pid}).execute().data[0]


@router.post("/applications/{application_id}/documents", status_code=201)
def upload_document(application_id: UUID, file: UploadFile = File(...),
                    required_document_id: UUID | None = Form(None),
                    user: CurrentUser = Depends(require_student), db: Client = Depends(get_db)):
    app_rows = db.table("applications").select("id,status").eq("id", str(application_id)) \
        .eq("student_id", user.id).limit(1).execute().data
    if not app_rows:
        raise HTTPException(404, "Application not found")
    if app_rows[0].get("status") in ("approved", "rejected"):
        raise HTTPException(409, "This application has already been decided, so documents can no longer be changed")
    limit(db, f"upload:{user.id}", 30, 3600, "Too many uploads. Please try again later.")
    if file.content_type not in ALLOWED_DOC_TYPES:
        raise HTTPException(400, "Only PDF, JPG or PNG files are allowed")
    data = file.file.read(get_settings().max_student_file_mb * 1024 * 1024 + 1)
    if len(data) > get_settings().max_student_file_mb * 1024 * 1024:
        raise HTTPException(400, f"File is larger than {get_settings().max_student_file_mb} MB")
    if not _looks_like(data, file.content_type):
        raise HTTPException(400, "This file is not a real PDF, JPG or PNG")

    path = rag.storage_path(f"{user.id}/{application_id}", file.filename or "document")
    db.storage.from_(DOCS_BUCKET).upload(path, data, {"content-type": file.content_type})
    return db.table("uploaded_documents").insert({
        "student_id": user.id, "application_id": str(application_id),
        "required_document_id": str(required_document_id) if required_document_id else None,
        "file_path": path, "file_name": file.filename or "document",
    }).execute().data[0]


@router.post("/chat")
def chat(body: ChatRequest, user: CurrentUser = Depends(require_student), db: Client = Depends(get_db)):
    """AI Chat: answers only from Indus University data (RAG)."""
    limit(db, f"chat-min:{user.id}", 8, 60, "You are sending messages too fast. Please wait a minute.")
    limit(db, f"chat-day:{user.id}", 150, 86400, "Daily chat limit reached. Please come back tomorrow.")
    conv = str(body.conversation_id or uuid4())
    history = db.table("chat_history").select("role,content").eq("student_id", user.id) \
        .eq("conversation_id", conv).order("created_at", desc=True).limit(6).execute().data[::-1]
    result = rag.answer(db, body.message, history)
    db.table("chat_history").insert([
        {"student_id": user.id, "conversation_id": conv, "role": "user", "content": body.message, "sources": []},
        {"student_id": user.id, "conversation_id": conv, "role": "assistant",
         "content": result["answer"], "sources": result["sources"]},
    ]).execute()
    return {"conversation_id": conv, **result}


@router.get("/chat/history")
def chat_history(conversation_id: UUID | None = None, user: CurrentUser = Depends(require_student),
                 db: Client = Depends(get_db)):
    query = db.table("chat_history").select("*").eq("student_id", user.id).order("created_at")
    if conversation_id:
        query = query.eq("conversation_id", str(conversation_id))
    return query.limit(500).execute().data
