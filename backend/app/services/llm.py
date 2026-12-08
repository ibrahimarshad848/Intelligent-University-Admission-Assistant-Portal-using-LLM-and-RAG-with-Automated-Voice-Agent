"""Google Gemini (free tier) for embeddings and answers."""
import time
from functools import lru_cache

from fastapi import HTTPException
from google import genai
from google.genai import types

from ..config import get_settings

EMBED_BATCH = 50


@lru_cache
def _client() -> genai.Client:
    key = get_settings().gemini_api_key
    if not key:
        raise HTTPException(500, "GEMINI_API_KEY is missing in .env")
    return genai.Client(api_key=key)


def _with_retry(fn, attempts: int = 4):
    """Free tier has per-minute limits: wait and retry on 429 / 503."""
    for i in range(attempts):
        try:
            return fn()
        except Exception as e:  # noqa: BLE001
            msg = str(e)
            if i < attempts - 1 and ("429" in msg or "503" in msg or "RESOURCE_EXHAUSTED" in msg):
                time.sleep(5 * (i + 1) ** 2)
                continue
            if isinstance(e, HTTPException):
                raise
            # A clear error the app can show, instead of a crash the browser sees as "server not reachable".
            raise HTTPException(503, f"AI service error: {msg[:300]}") from e


def embed(texts: list[str], task_type: str = "RETRIEVAL_DOCUMENT") -> list[list[float]]:
    s = get_settings()
    out: list[list[float]] = []
    for start in range(0, len(texts), EMBED_BATCH):
        batch = texts[start:start + EMBED_BATCH]
        res = _with_retry(lambda: _client().models.embed_content(
            model=s.gemini_embedding_model,
            contents=batch,
            config=types.EmbedContentConfig(task_type=task_type, output_dimensionality=s.embedding_dimensions),
        ))
        out.extend(list(e.values) for e in res.embeddings)
    return out


def embed_query(text: str) -> list[float]:
    return embed([text], task_type="RETRIEVAL_QUERY")[0]


_working_model: str | None = None


def _chat_models() -> list[str]:
    s = get_settings()
    names = [s.gemini_chat_model] + [m.strip() for m in s.gemini_fallback_models.split(",")]
    if _working_model:
        names.insert(0, _working_model)
    return list(dict.fromkeys(n for n in names if n))


def generate(prompt: str, system_prompt: str, temperature: float = 0.2) -> str:
    """Asks Gemini. If Google retires a model (404) the next one in the list is tried,
    so the chat keeps working without a code change."""
    global _working_model
    last: HTTPException | None = None
    for model in _chat_models():
        try:
            res = _with_retry(lambda: _client().models.generate_content(
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(system_instruction=system_prompt, temperature=temperature),
            ))
        except HTTPException as e:
            detail = str(e.detail)
            if "404" in detail or "NOT_FOUND" in detail or "not found" in detail.lower():
                last = e
                continue
            raise
        _working_model = model
        return (res.text or "").strip()
    raise last or HTTPException(503, "AI service error: no chat model available")
