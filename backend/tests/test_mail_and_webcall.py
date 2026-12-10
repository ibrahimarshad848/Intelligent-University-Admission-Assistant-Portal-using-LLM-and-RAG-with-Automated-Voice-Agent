"""Web call returns what the new Retell browser SDK needs; emails go through our SMTP outbox."""
from types import SimpleNamespace

from app.config import get_settings
from app.services import calls, mailer


class DB:
    """Tiny fake: remembers inserts/updates per table, returns canned select data."""
    def __init__(self, select=None):
        self.select_data = select or {}
        self.inserts, self.updates = [], []

    def table(self, name):
        db = self

        class Q:
            _data = db.select_data.get(name, [])

            def insert(self, row):
                db.inserts.append((name, row))
                self._data = [{"id": f"{name}-1", **row}]
                return self

            def update(self, ch):
                db.updates.append((name, ch))
                return self

            def __getattr__(self, _):
                return lambda *a, **k: self

            def execute(self):
                return SimpleNamespace(data=self._data)
        return Q()


def test_web_call_passes_gateway_transport(monkeypatch):
    monkeypatch.setenv("RETELL_AGENT_ID", "agent_x")
    monkeypatch.setenv("RETELL_API_KEY", "k")
    get_settings.cache_clear()
    calls._retell.cache_clear()
    from retell.types.create_web_call_response import CreateWebCallResponse
    fake = CreateWebCallResponse(access_token="tok", call_id="call_1", expires_at=1,
                                 ice_servers=[{"urls": "stun:stun.example"}], transport="gateway")
    monkeypatch.setattr(calls, "_retell", lambda: SimpleNamespace(call=SimpleNamespace(create_web_call=lambda **k: fake)))
    db = DB({"profiles": [{"id": "s1", "full_name": "Ali", "phone": None, "role": "student"}]})
    out = calls.start_web_call(db, "s1", None, "general_help", "s1", "student")
    assert out["transport"] == "gateway" and out["call_id"] == "call_1"
    assert out["ice_servers"] == [{"urls": "stun:stun.example"}]
    assert out["agent"]["student_name"] == "Ali"
    assert ("call_logs", {"external_call_id": "call_1"}) in db.updates
    get_settings.cache_clear()


def test_mail_not_configured_marks_failed(monkeypatch):
    monkeypatch.delenv("SMTP_USER", raising=False)
    get_settings.cache_clear()
    db = DB()
    assert mailer.send(db, "a@b.c", "s", "<p>x</p>", "verify") is False
    assert db.updates[-1][1]["status"] == "failed"


def test_mail_sent_and_retry(monkeypatch):
    monkeypatch.setenv("SMTP_USER", "me@gmail.com")
    monkeypatch.setenv("SMTP_PASSWORD", "abcd efgh ijkl mnop")
    get_settings.cache_clear()
    sent = []
    monkeypatch.setattr(mailer, "_smtp_send", lambda to, sub, h: sent.append(to))
    db = DB()
    assert mailer.send(db, "a@b.c", "Hi", "<p>x</p>", "decision") is True
    assert sent == ["a@b.c"] and db.updates[-1][1]["status"] == "sent"

    def boom(*a):
        raise OSError("timeout")
    monkeypatch.setattr(mailer, "_smtp_send", boom)
    monkeypatch.setattr(mailer.time, "sleep", lambda s: None)
    db2 = DB()
    assert mailer.send(db2, "a@b.c", "Hi", "<p>x</p>", "decision") is False
    assert db2.updates[-1][1]["status"] == "failed" and db2.updates[-1][1]["attempts"] == 2
    get_settings.cache_clear()


def test_templates_escape_html():
    _, html = mailer.decision("<b>x</b>", "BSCS", "approved", "<script>", "https://x/y")
    assert "<script>" not in html and "APPROVED" in html
