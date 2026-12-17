"""Voice agent: answers from knowledge given at call start, human settings, managed Retell LLM."""
from types import SimpleNamespace

from app.config import get_settings
from app.services import calls, voice_agent
from tests.test_mail_and_webcall import DB


class FakeLLM:
    def __init__(self, items=None):
        self.items, self.created, self.updated = items or [], [], []

    def list(self, limit=100):
        return SimpleNamespace(items=self.items, has_more=False)

    def create(self, **k):
        self.created.append(k)
        return SimpleNamespace(llm_id="llm_new")

    def update(self, llm_id, **k):
        self.updated.append((llm_id, k))

    def retrieve(self, llm_id):
        return SimpleNamespace(llm_id=llm_id, general_prompt="old")


def _reset(monkeypatch, **env):
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    get_settings.cache_clear()
    voice_agent._llm_id = None


def test_creates_llm_once_with_prompt_and_tools(monkeypatch):
    _reset(monkeypatch)
    llm = FakeLLM()
    r = SimpleNamespace(llm=llm)
    assert voice_agent.ensure_llm(r) == "llm_new"
    assert voice_agent.ensure_llm(r) == "llm_new" and len(llm.created) == 1  # cached
    k = llm.created[0]
    assert voice_agent.MARKER in k["general_prompt"] and "{{portal_facts}}" in k["general_prompt"]
    assert "{{language_rule}}" in k["general_prompt"] and "ek minute" in k["general_prompt"]
    assert {t["name"] for t in k["general_tools"]} == {"ask_indus_knowledge", "end_call"}
    tool = k["general_tools"][0]
    assert tool["url"].endswith("/webhooks/retell/knowledge") and tool["timeout_ms"] <= 10000


def test_updates_old_prompt_and_reuses_current(monkeypatch):
    _reset(monkeypatch)
    old = SimpleNamespace(llm_id="llm_old", general_prompt=f"{voice_agent.MARKER} v1 ...")
    other = SimpleNamespace(llm_id="llm_other", general_prompt="someone else's prompt")
    llm = FakeLLM([other, old])
    assert voice_agent.ensure_llm(SimpleNamespace(llm=llm)) == "llm_old"
    assert llm.updated and llm.updated[0][0] == "llm_old" and not llm.created

    voice_agent._llm_id = None
    cur = SimpleNamespace(llm_id="llm_cur", general_prompt=voice_agent.GENERAL_PROMPT)
    llm2 = FakeLLM([cur])
    assert voice_agent.ensure_llm(SimpleNamespace(llm=llm2)) == "llm_cur" and not llm2.updated


def test_llm_failure_falls_back_to_dashboard_prompt(monkeypatch):
    _reset(monkeypatch)

    class Boom:
        def list(self, **k):
            raise RuntimeError("retell down")
    assert voice_agent.ensure_llm(SimpleNamespace(llm=Boom())) is None


def test_human_settings_cancel_background_voices():
    for lang in ("ur", "en"):
        h = voice_agent.human_settings(lang)
        assert h["denoising_mode"] == "noise-and-background-speech-cancellation"
        assert h["stt_mode"] == "fast" and h["responsiveness"] == 1.0
        assert h["enable_backchannel"] and h["backchannel_words"]


def test_extra_knowledge_orders_and_caps(monkeypatch):
    voice_agent._kcache.clear()
    db = DB({"rag_sources": [{"id": "a", "title": "indus.edu.pk/fee.php"}, {"id": "b", "title": "Prospectus 2027.pdf"}],
             "rag_chunks": [{"source_id": "a", "chunk_index": 0, "content": "fee text"},
                            {"source_id": "b", "chunk_index": 0, "content": "prospectus   text"}]})
    text = voice_agent.extra_knowledge(db)
    assert text.index("Prospectus") < text.index("fee.php") and "prospectus text" in text
    monkeypatch.setattr(voice_agent, "KNOWLEDGE_MAX_CHARS", 30)
    voice_agent._kcache.clear()
    assert "fee text" not in voice_agent.extra_knowledge(db)
    voice_agent._kcache.clear()


def test_web_call_uses_managed_llm_and_passes_knowledge(monkeypatch):
    _reset(monkeypatch, RETELL_AGENT_ID="agent_x", RETELL_API_KEY="k")
    from retell.types.create_web_call_response import CreateWebCallResponse
    fake = CreateWebCallResponse(access_token="t", call_id="c", expires_at=1, ice_servers=[], transport="gateway")
    seen = []
    calls._voice_cache.clear()
    monkeypatch.setattr(voice_agent, "knowledge_variables",
                        lambda db: {"portal_facts": "PROGRAMS: BSCS", "extra_knowledge": "FAQ"})
    r = SimpleNamespace(call=SimpleNamespace(create_web_call=lambda **k: seen.append(k) or fake),
                        voice=SimpleNamespace(list=lambda: []), llm=FakeLLM())
    monkeypatch.setattr(calls, "_retell", lambda: r)
    db = DB({"profiles": [{"id": "s1", "full_name": "Ali Khan", "phone": None, "role": "student"}]})
    calls.start_web_call(db, "s1", None, "general_help", "s1", "student", language="ur")
    k = seen[0]
    agent = k["agent_override"]["agent"]
    assert agent["response_engine"] == {"type": "retell-llm", "llm_id": "llm_new"}
    assert agent["language"] == "ur-IN" and agent["denoising_mode"].startswith("noise-and-background")
    dyn = k["retell_llm_dynamic_variables"]
    assert dyn["portal_facts"] == "PROGRAMS: BSCS" and dyn["extra_knowledge"] == "FAQ"
    assert "PROGRAMS: BSCS" in dyn["call_purpose"]  # old dashboard prompt also gets the knowledge
    get_settings.cache_clear()
    voice_agent._llm_id = None
