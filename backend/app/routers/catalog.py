"""Public information screens: programs, fees, scholarships, deadlines, required documents."""
from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from ..db import get_db

router = APIRouter(tags=["University information"])


@router.get("/programs")
def list_programs(q: str | None = None, department: str | None = None, include_inactive: bool = False,
                  db: Client = Depends(get_db)):
    query = db.table("programs").select("*").order("name")
    if not include_inactive:
        query = query.eq("is_active", True)
    if department:
        query = query.eq("department", department)
    if q:
        safe = q.replace(",", " ").replace("(", " ").replace(")", " ").strip()
        query = query.or_(f"name.ilike.%{safe}%,department.ilike.%{safe}%,code.ilike.%{safe}%")
    return query.execute().data


@router.get("/programs/{program_id}")
def get_program(program_id: UUID, db: Client = Depends(get_db)):
    rows = db.table("programs").select("*").eq("id", str(program_id)).limit(1).execute().data
    if not rows:
        raise HTTPException(404, "Program not found")
    pid = str(program_id)
    return {
        **rows[0],
        "fees": db.table("fee_structure").select("*").eq("program_id", pid).execute().data,
        "deadlines": db.table("deadlines").select("*").or_(f"program_id.eq.{pid},program_id.is.null")
                       .order("event_date").execute().data,
        "required_documents": db.table("required_documents").select("*")
                                .or_(f"program_id.eq.{pid},program_id.is.null").execute().data,
    }


@router.get("/fees")
def list_fees(program_id: UUID | None = None, db: Client = Depends(get_db)):
    query = db.table("fee_structure").select("*, program:programs(id,name,department)")
    if program_id:
        query = query.eq("program_id", str(program_id))
    return query.execute().data


@router.get("/scholarships")
def list_scholarships(db: Client = Depends(get_db)):
    return db.table("scholarships").select("*").eq("is_active", True).order("name").execute().data


@router.get("/deadlines")
def list_deadlines(upcoming_only: bool = True, program_id: UUID | None = None, db: Client = Depends(get_db)):
    query = db.table("deadlines").select("*, program:programs(id,name)").order("event_date")
    if upcoming_only:
        query = query.gte("event_date", date.today().isoformat())
    if program_id:
        query = query.or_(f"program_id.eq.{program_id},program_id.is.null")
    return query.execute().data


@router.get("/required-documents")
def list_required_documents(program_id: UUID | None = None, db: Client = Depends(get_db)):
    query = db.table("required_documents").select("*, program:programs(id,name)")
    if program_id:
        query = query.or_(f"program_id.eq.{program_id},program_id.is.null")
    return query.execute().data
