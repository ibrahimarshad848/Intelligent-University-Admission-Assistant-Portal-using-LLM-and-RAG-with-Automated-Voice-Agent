"""RAG: put Indus University files into the database, then answer questions from them."""
import logging
import uuid
from typing import Any

from supabase import Client

from . import llm
from .facts import portal_facts
from .chunking import chunk_text
from .text_extract import extract_from_file, extract_from_url

log = logging.getLogger(__name__)
RAG_BUCKET = "rag-files"
NO_DATA_ANSWER = (
    "I could not find this in the Indus University information I have. "
    "Please contact the admissions office for help."
)


def ingest_source(db: Client, source_id: str) -> None:
    """Runs in the background after an admin adds a file or link."""
    src = db.table("rag_sources").select("*").eq("id", source_id).single().execute().data
    db.table("rag_sources").update({"status": "processing", "error_message": None}).eq("id", source_id).execute()
    try:
        if src["source_type"] == "file":
            data = db.storage.from_(RAG_BUCKET).download(src["file_path"])
            pieces = extract_from_file(data, src["file_path"], None)
        else:
            pieces = extract_from_url(src["url"])

        chunks: list[tuple[str, dict]] = []
        for text, meta in pieces:
            for c in chunk_text(text):
                chunks.append((c, meta))
        if not chunks:
            raise ValueError("No readable text found (scanned PDFs without text are not supported yet)")

        vectors = llm.embed([c for c, _ in chunks])
        db.table("rag_chunks").delete().eq("source_id", source_id).execute()
        rows = [
            {"source_id": source_id, "chunk_index": i, "content": c, "metadata": m, "embedding": v}
            for i, ((c, m), v) in enumerate(zip(chunks, vectors))
        ]
        for start in range(0, len(rows), 100):
            db.table("rag_chunks").insert(rows[start:start + 100]).execute()
        db.table("rag_sources").update({"status": "ready", "chunk_count": len(rows)}).eq("id", source_id).execute()
    except Exception as e:  # noqa: BLE001
        log.exception("RAG ingest failed for %s", source_id)
        db.table("rag_sources").update({"status": "failed", "error_message": str(e)[:500]}).eq("id", source_id).execute()


def get_ai_settings(db: Client) -> dict[str, Any]:
    return db.table("ai_settings").select("*").eq("id", 1).single().execute().data


def answer(db: Client, question: str, history: list[dict] | None = None, voice: bool = False) -> dict[str, Any]:
    """Answers from (1) the portal's own tables (programs, fees, scholarships, dates, documents)
    and (2) the most similar chunks of the indexed Indus University pages and files."""
    settings = get_ai_settings(db)
    try:
        facts = portal_facts(db)
    except Exception:  # noqa: BLE001
        log.exception("could not load portal facts")
        facts = ""
    try:
        qvec = llm.embed_query(question)
        matches = db.rpc("match_rag_chunks", {"query_embedding": qvec, "match_count": settings["top_k"]}).execute().data or []
    except Exception:  # noqa: BLE001
        log.exception("RAG search failed")
        matches = []
    matches = [m for m in matches if (m.get("similarity") or 0) >= 0.3]

    if not matches and not facts:
        return {"answer": NO_DATA_ANSWER, "sources": []}

    context = "\n\n".join(f"[{i + 1}] (from: {m['source_title']})\n{m['content']}" for i, m in enumerate(matches))
    past = ""
    if history:
        past = "\n".join(f"{h['role']}: {h['content']}" for h in history[-6:])
        past = f"Earlier conversation:\n{past}\n\n"
    style = ("This answer will be SPOKEN on a phone call: 1-4 short sentences, no lists, no symbols, no markdown. "
             "If asked for all programs, name them naturally in one or two sentences. "
             if voice else "")
    prompt = (
        f"{past}OFFICIAL PORTAL DATA (always correct and complete for programs, fees, scholarships, dates, documents):\n"
        f"{facts or '(none)'}\n\n"
        f"More Indus University information:\n{context or '(none)'}\n\n"
        f"Student question: {question}\n\n"
        f"Answer using only the information above. {style}"
        "Reply in the same language the student used (Urdu script, Roman Urdu or English). "
        "If it is really not there, say you do not know and suggest the admissions office."
    )
    text = llm.generate(prompt, settings["system_prompt"], float(settings["temperature"]))

    sources, seen = [], set()
    if facts:
        sources.append({"source_id": None, "title": "Portal data (programs, fees, scholarships, dates)", "page": None})
    for m in matches:
        if m["source_id"] not in seen:
            seen.add(m["source_id"])
            sources.append({"source_id": m["source_id"], "title": m["source_title"],
                            "page": (m.get("metadata") or {}).get("page")})
    return {"answer": text or NO_DATA_ANSWER, "sources": sources}


def storage_path(prefix: str, filename: str) -> str:
    safe = "".join(ch if ch.isalnum() or ch in "._-" else "_" for ch in filename)[-100:]
    return f"{prefix}/{uuid.uuid4().hex}-{safe}"
