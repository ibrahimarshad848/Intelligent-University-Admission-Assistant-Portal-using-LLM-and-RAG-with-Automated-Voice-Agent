"""The AI (chat and voice agent) must know the programs from the portal tables, not only the web pages."""
from types import SimpleNamespace

from app.services import facts, rag


class DB:
    def __init__(self, tables):
        self.tables = tables

    def table(self, name):
        data = self.tables.get(name, [])

        class Q:
            def __getattr__(self, _):
                return lambda *a, **k: self

            def execute(self):
                return SimpleNamespace(data=data)
        return Q()

    def rpc(self, *a, **k):
        return SimpleNamespace(execute=lambda: SimpleNamespace(data=[]))


TABLES = {
    "programs": [{"id": "p1", "name": "BS Computer Science", "department": "Computing", "duration_years": 4,
                  "min_percentage": 50, "allowed_groups": ["ics"], "seats": 100},
                 {"id": "p2", "name": "BE Civil Engineering", "department": "Engineering"}],
    "fee_structure": [{"program_id": "p1", "academic_year": "Fall 2026", "admission_fee": 9500,
                       "semester_fee": 127500, "total_fee": 1190000, "currency": "PKR"}],
    "scholarships": [{"name": "Merit", "coverage_percentage": 50, "criteria": "80% marks"}],
}


def test_facts_list_programs_and_fees():
    facts._cache.clear()
    text = facts.portal_facts(DB(TABLES))
    assert "BS Computer Science" in text and "BE Civil Engineering" in text and "(2 in total)" in text
    assert "127,500" in text and "Merit (50% fee off)" in text


def test_answer_uses_portal_data_even_without_rag_matches(monkeypatch):
    facts._cache.clear()
    seen = {}
    monkeypatch.setattr(rag, "get_ai_settings", lambda db: {"top_k": 5, "system_prompt": "x", "temperature": 0.2})
    monkeypatch.setattr(rag.llm, "embed_query", lambda q: [0.0])
    monkeypatch.setattr(rag.llm, "generate", lambda prompt, sp, t: seen.setdefault("p", prompt) and "We offer BSCS and BE Civil.")
    out = rag.answer(DB(TABLES), "Indus kaun se programs offer karti hai?", voice=True)
    assert out["answer"] == "We offer BSCS and BE Civil."
    assert "BE Civil Engineering" in seen["p"] and "SPOKEN" in seen["p"]


def test_reply_language_follows_the_question():
    for q in ("Which scholarships are available?", "How are you dear", "I want to get admissions in Indus tell me about indus",
              "What is the fee for BS Computer Science?", "Hi"):
        assert rag.reply_language(q) == "English", q
    for q in ("BS Computer Science ki fee kitni hai aur eligibility kya hai?", "Kya Haal hain badsha?",
              "ke app mein kya calling agent ki feature hai ismein"):
        assert rag.reply_language(q).startswith("Roman Urdu"), q
    assert rag.reply_language("فیس کتنی ہے؟") == "Urdu script"


def test_chat_prompt_has_language_rule_and_portal_features(monkeypatch):
    facts._cache.clear()
    seen = {}
    monkeypatch.setattr(rag, "get_ai_settings", lambda db: {"top_k": 5, "system_prompt": "x", "temperature": 0.2})
    monkeypatch.setattr(rag.llm, "embed_query", lambda q: [0.0])
    monkeypatch.setattr(rag.llm, "generate", lambda prompt, sp, t: seen.setdefault("p", prompt) and "ok")
    rag.answer(DB(TABLES), "Does the app have a calling agent?", [{"role": "user", "content": "fee kitni hai"}])
    assert "whole reply in English" in seen["p"] and "the portal has a calling agent" in seen["p"]
