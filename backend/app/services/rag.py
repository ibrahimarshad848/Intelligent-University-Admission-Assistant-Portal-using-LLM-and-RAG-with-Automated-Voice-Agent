"""RAG: put Indus University files into the database, then answer questions from them."""
import logging
import re
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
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


_settings_cache: dict[str, tuple[float, dict]] = {}


def get_ai_settings(db: Client, max_age: float = 60) -> dict[str, Any]:
    """Cached for a minute: every saved round trip makes the voice agent answer sooner."""
    hit = _settings_cache.get("s")
    if hit and time.time() - hit[0] < max_age:
        return hit[1]
    data = db.table("ai_settings").select("*").eq("id", 1).single().execute().data
    _settings_cache["s"] = (time.time(), data)
    return data


def _safe_facts(db: Client) -> str:
    try:
        return portal_facts(db)
    except Exception:  # noqa: BLE001
        log.exception("could not load portal facts")
        return ""


def _search(db: Client, question: str, top_k: int) -> list[dict]:
    try:
        qvec = llm.embed_query(question)
        return db.rpc("match_rag_chunks", {"query_embedding": qvec, "match_count": top_k}).execute().data or []
    except Exception:  # noqa: BLE001
        log.exception("RAG search failed")
        return []


_ROMAN_URDU = set("""hai hain ho hun hoon kya kia kitni kitna kitne kaise kaisa kesay kab kahan kon kaun konsi kaunsa mein mujhe mujhay
mera meri mere main hum aap tum batao bataen batayen btao chahiye chahta chahti nahi nahin aur liye karna karni karte sakta sakti
sakte wala wali yeh yaar acha achcha theek haal ke ki ka se ko""".split())


def reply_language(question: str) -> str:
    """Decided by code: the model used to slip into Roman Urdu for English questions."""
    if re.search(r"[\u0600-\u06FF]", question):
        return "Urdu script"
    words = re.findall(r"[a-z]+", question.lower())
    hits = sum(w in _ROMAN_URDU for w in words)
    return "Roman Urdu (Urdu in English letters)" if hits >= 2 or (hits and len(words) <= 3) else "English"


def answer(db: Client, question: str, history: list[dict] | None = None, voice: bool = False) -> dict[str, Any]:
    """Answers from (1) the portal's own tables (programs, fees, scholarships, dates, documents)
    and (2) the most similar chunks of the indexed Indus University pages and files."""
    settings = get_ai_settings(db)
    # Portal tables and the vector search run at the same time (both wait on the network).
    with ThreadPoolExecutor(max_workers=2) as pool:
        f_facts = pool.submit(_safe_facts, db)
        f_matches = pool.submit(_search, db, question, settings["top_k"])
        facts, matches = f_facts.result(), f_matches.result()
    matches = [m for m in matches if (m.get("similarity") or 0) >= 0.3]

    if not matches and not facts:
        return {"answer": NO_DATA_ANSWER, "sources": []}

    context = "\n\n".join(f"[{i + 1}] (from: {m['source_title']})\n{m['content']}" for i, m in enumerate(matches))
    past = ""
    if history:
        past = "\n".join(f"{h['role']}: {h['content']}" for h in history[-6:])
        past = f"Earlier conversation:\n{past}\n\n"
    style = ("This answer will be SPOKEN on a phone call: 1-3 short, warm sentences, no lists, no symbols, "
             "no markdown, numbers written the way people say them. Give the real details first. "
             "If asked for all programs, name them naturally in one or two sentences. "
             "Never reply with only 'visit the website' or 'contact the office': if the exact detail is missing, "
             "share the closest information you do have, then mention the admissions office for that one detail. "
             if voice else "")
    language = ("Reply in the same language the student used (Urdu script, Roman Urdu or English)." if voice else
                f"Write the whole reply in {reply_language(question)}, even if earlier messages used another language.")
    prompt = (
        f"{past}OFFICIAL PORTAL DATA (always correct and complete for programs, fees, scholarships, dates, documents):\n"
        f"{facts or '(none)'}\n\n"
        f"More Indus University information:\n{context or '(none)'}\n\n"
        f"Student question: {question}\n\n"
        f"Answer using only the information above. {style}"
        f"{language} "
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
