"""Indus University Admission Assistant - backend API.

Run:  uvicorn app.main:app --reload
Docs: http://localhost:8000/docs
"""
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .routers import admin, auth, calls, catalog, student

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="Indus University Admission Assistant API",
    version="0.1.0",
    description="RAG chat, eligibility checks, applications and admin tools for Indus University admissions.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(catalog.router)
app.include_router(student.router)
app.include_router(admin.router)
app.include_router(calls.router)
