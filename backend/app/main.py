"""Indus University Admission Assistant - backend API.

Run:  uvicorn app.main:app --reload
Docs: http://localhost:8000/docs
"""
import logging
import os

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from supabase import Client

from .config import get_settings
from .db import get_db
from .routers import admin, auth, calls, catalog, student

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("app")

app = FastAPI(
    title="Indus University Admission Assistant API",
    version="0.1.0",
    description="RAG chat, eligibility checks, applications and admin tools for Indus University admissions.",
)


async def safety_net(request: Request, call_next):
    """Any unexpected error becomes a clean JSON 500 (with CORS headers, since this runs inside
    the CORS layer), so the website can show a message instead of "server not reachable"."""
    try:
        response = await call_next(request)
    except Exception:  # noqa: BLE001
        log.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse({"detail": "Something went wrong on our side. Please try again."}, status_code=500)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("X-Frame-Options", "DENY")
    return response


app.middleware("http")(safety_net)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_credentials=False,  # the API uses a Bearer token, never cookies
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}


@app.get("/cron/keepalive", include_in_schema=False)
def keepalive(authorization: str | None = Header(None), db: Client = Depends(get_db)):
    """Called once a day by Vercel Cron. A tiny database read keeps the free Supabase
    project from being paused after 7 days without activity."""
    secret = os.getenv("CRON_SECRET")
    if secret and authorization != f"Bearer {secret}":
        raise HTTPException(401, "Unauthorized")
    db.table("programs").select("id").limit(1).execute()
    from .services import mailer
    retried = mailer.retry_failed(db) if mailer.configured() else None
    return {"status": "ok", "emails": retried}


app.include_router(auth.router)
app.include_router(catalog.router)
app.include_router(student.router)
app.include_router(admin.router)
app.include_router(calls.router)
