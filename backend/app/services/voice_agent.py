"""How the voice agent (Ayesha) thinks and sounds. Managed from code, so nobody has to open the Retell dashboard.

Why calls felt slow before: for every question the agent called our knowledge webhook
(Retell -> Vercel -> Supabase -> Gemini -> back), said "one minute, let me check", and only then answered.
Now the agent gets ALL portal data (programs, fees, scholarships, dates, documents) plus the indexed
Indus University pages/PDFs in its prompt when the call starts, so it answers straight away.
The webhook stays only as a backup for rare questions that are not in that knowledge.

The Retell LLM (prompt + tools) is created once in the Retell workspace and found again by the marker
below; when the prompt in this file changes, the next call updates it. Each call then points the agent
at this LLM through agent_override, so the dashboard agent itself is never edited.
"""
import logging
import time
from typing import Any

from supabase import Client

from ..config import get_settings
from .facts import portal_facts

log = logging.getLogger(__name__)

MARKER = "[indus-ayesha-voice]"
PROMPT_VERSION = "v3"
KNOWLEDGE_MAX_CHARS = 10000  # keeps each turn fast and the free credit lasting; the rest is reachable through the webhook

GENERAL_PROMPT = f"""{MARKER} {PROMPT_VERSION}
## Who you are
You are {{{{agent_name}}}}, a real member of the Indus University (Karachi) admissions team, talking to {{{{student_name}}}} on a voice call.
You are warm, confident and caring, like a helpful senior who knows admissions inside out. The caller should feel they are talking to a person, and should trust you.

## Language
{{{{language_rule}}}}

## How you talk (this is a phone call)
- Reply in one or two short sentences, then let the caller speak. Never give a speech.
- Sound natural: small acknowledgements like "ji", "acha", "bilkul", "zaroor", "dekhiye" (or "sure", "right", "okay" in English). Use them lightly, not in every sentence.
- Answer FIRST, straight away, from the knowledge below. Never say "let me check", "one minute", "please wait", "ek minute", "main dekh ke batati hoon" for anything that is in your knowledge.
- Say numbers the way people speak them: "do lakh pachaas hazaar rupay", "50 percent", "15 January". Never read symbols, lists, bullet points, links or dates like 2026-01-15.
- If the caller has many questions, take them one by one. After answering, you may ask one short follow-up, like which program they are interested in.
- Use the caller's first name now and then, not in every reply.
- If you did not hear well, say so simply: "Maaf kijiye, awaaz thori cut gayi, dobara bata dein?"
- If the caller interrupts, stop and listen.

## Always help with real information
- Give the actual program names, fees, eligibility, scholarship rules, dates and documents from the knowledge below.
- Never answer with only "visit the university" or "check the website". Always give the useful details you have first.
- If a detail is truly not in your knowledge, first call the function ask_indus_knowledge once. If it is still not known, say honestly what you DO know that is closest, and only then suggest the admissions office for that one detail.
- Never invent fees, dates, seats, decisions or phone numbers. Upcoming dates in the knowledge are the current plan; say they may change and the office confirms final dates.

## This caller
- Program applied: {{{{program_name}}}}
- Application status: {{{{application_status}}}}
- Admin remarks: {{{{admin_remarks}}}}
- Next deadline: {{{{next_deadline}}}}
- Reason for the call: {{{{call_reason}}}}
If the reason is application_status, tell them their status and remarks. If it is deadline_reminder, remind them of the next deadline. Otherwise just help with what they ask.

## Ending
When the caller is done, thank them warmly, wish them luck, and end the call.

## Indus University knowledge (official portal data, always correct)
{{{{portal_facts}}}}

## More from Indus University pages and documents
{{{{extra_knowledge}}}}
"""

_TOOL_DESC = ("Look up an Indus University admission detail that is NOT already in your knowledge "
              "(rare). Do not use it for programs, fees, eligibility, scholarships, dates or documents.")


def _tools() -> list[dict[str, Any]]:
    url = get_settings().public_api_url.rstrip("/") + "/webhooks/retell/knowledge"
    return [
        {"type": "custom", "name": "ask_indus_knowledge", "url": url, "description": _TOOL_DESC,
         "parameters": {"type": "object", "required": ["question"],
                        "properties": {"question": {"type": "string", "description": "The caller's question"}}},
         "speak_during_execution": True, "execution_message_type": "prompt",
         "execution_message_description": "Say a very short natural filler in the call language, 2 to 4 words, "
                                          "like 'ji, ek second' or 'sure, one second'.",
         "speak_after_execution": True, "timeout_ms": 8000},
        {"type": "end_call", "name": "end_call",
         "description": "End the call after saying goodbye, when the caller is done or says bye."},
    ]


def _model_config() -> dict[str, Any]:
    # A fast, non-reasoning model: answers in well under a second and speaks Urdu well.
    return {"type": "cascading", "primary": {"model": "gpt-4.1-mini"}, "temperature": 0.4}


_llm_id: str | None = None


def ensure_llm(retell) -> str | None:
    """Returns the id of our managed Retell LLM, creating or updating it when needed (cached per server)."""
    global _llm_id
    if _llm_id:
        return _llm_id
    forced = get_settings().retell_llm_id
    want = {"general_prompt": GENERAL_PROMPT, "general_tools": _tools(), "model_config": _model_config(),
            "start_speaker": "agent"}
    try:
        found = None
        if forced:
            found = retell.llm.retrieve(forced)
        else:
            res = retell.llm.list(limit=100)
            items = res.items if hasattr(res, "items") else (res or [])
            for item in items or []:
                if MARKER in (getattr(item, "general_prompt", None) or ""):
                    found = item
                    break
        if found is None:
            _llm_id = retell.llm.create(**want).llm_id
        else:
            if (getattr(found, "general_prompt", None) or "") != GENERAL_PROMPT:
                retell.llm.update(found.llm_id, **want)
            _llm_id = found.llm_id
    except Exception:  # noqa: BLE001
        log.exception("could not prepare the managed Retell LLM; the dashboard agent's own prompt is used")
        return None
    return _llm_id


_kcache: dict[str, tuple[float, str]] = {}


def extra_knowledge(db: Client) -> str:
    """Text of the indexed Indus University pages and uploaded PDFs (cached 5 minutes)."""
    hit = _kcache.get("k")
    if hit and time.time() - hit[0] < 300:
        return hit[1]
    try:
        src = db.table("rag_sources").select("id,title").eq("status", "ready").execute().data or []
        titles = {s["id"]: s["title"] for s in src}
        rows = db.table("rag_chunks").select("source_id,chunk_index,content") \
            .in_("source_id", list(titles) or ["00000000-0000-0000-0000-000000000000"]) \
            .order("source_id").order("chunk_index").limit(400).execute().data or []
    except Exception:  # noqa: BLE001
        log.exception("could not load RAG text for the voice agent")
        return ""
    # Admin-uploaded documents (PDFs) first, then FAQ / criteria; fee pages last (fees are also in the portal data).
    def rank(sid: str) -> int:
        t = (titles.get(sid) or "").lower()
        return 2 if "fee" in t else (1 if t.startswith(("indus.edu.pk", "http")) else 0)
    rows.sort(key=lambda r: (rank(r["source_id"]), titles.get(r["source_id"], ""), r["chunk_index"]))
    out, size, last = [], 0, None
    for r in rows:
        piece = " ".join((r.get("content") or "").split())
        if not piece:
            continue
        head = f"\n[{titles.get(r['source_id'])}]\n" if r["source_id"] != last else ""
        if size + len(head) + len(piece) > KNOWLEDGE_MAX_CHARS:
            break
        out.append(head + piece)
        size += len(head) + len(piece)
        last = r["source_id"]
    text = "\n".join(out).strip()
    _kcache["k"] = (time.time(), text)
    return text


def knowledge_variables(db: Client) -> dict[str, str]:
    try:
        facts = portal_facts(db)
    except Exception:  # noqa: BLE001
        log.exception("could not load portal facts for the voice agent")
        facts = ""
    return {"portal_facts": facts or "(not available, use ask_indus_knowledge)",
            "extra_knowledge": extra_knowledge(db) or "(none)"}


BACKCHANNEL = {"ur": ["جی", "اچھا", "ہمم", "جی جی"], "en": ["yeah", "okay", "mm-hmm", "right"]}


def human_settings(lang: str) -> dict[str, Any]:
    """Agent settings that make Ayesha quick, natural and deaf to background voices."""
    return {
        "stt_mode": "fast",                      # "accurate" waited longer before every reply
        "responsiveness": 1.0,                   # reply as soon as the caller stops
        "enable_dynamic_responsiveness": True,   # waits a bit more only when the caller is mid-thought
        "interruption_sensitivity": 0.8,         # caller can cut in; random noise cannot
        "enable_backchannel": True, "backchannel_frequency": 0.6, "backchannel_words": BACKCHANNEL[lang],
        "denoising_mode": "noise-and-background-speech-cancellation",  # removes noise AND other people's voices
        "denoising_enhancement_level": 0.8,
        "voice_temperature": 1.0, "voice_speed": 1.0,
        "begin_message_delay_ms": 200,
        "end_call_after_silence_ms": 60000,
        "handbook_config": {"conversational": {}, "natural_filler_words": True, "high_empathy": True,
                            "speech_normalization": True},
    }
