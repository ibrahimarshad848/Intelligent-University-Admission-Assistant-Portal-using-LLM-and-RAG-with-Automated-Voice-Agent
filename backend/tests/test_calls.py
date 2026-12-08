import json

from fastapi.testclient import TestClient
from retell.lib.webhook_auth import symmetric

from app.config import get_settings
from app.db import get_db
from app.main import app
from app.services import calls


class Recorder:
    """Fake db that records call_logs updates."""
    def __init__(self):
        self.updates = []

    def table(self, name):
        rec = self

        class Q:
            def update(self, changes):
                rec.updates.append((name, changes))
                return self

            def __getattr__(self, _):
                return lambda *a, **k: self

            def execute(self):
                return self

            data = [{"id": "log1"}]
        return Q()


def _client(monkeypatch):
    monkeypatch.setenv("RETELL_API_KEY", "test_key")
    get_settings.cache_clear()
    calls._retell.cache_clear()
    db = Recorder()
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app), db


def test_webhook_rejects_bad_signature(monkeypatch):
    c, db = _client(monkeypatch)
    r = c.post("/webhooks/retell", content=b'{"event":"call_ended"}', headers={"x-retell-signature": "v=1,d=bad"})
    assert r.status_code == 401 and db.updates == []


def test_webhook_saves_call_result(monkeypatch):
    c, db = _client(monkeypatch)
    body = json.dumps({"event": "call_analyzed", "call": {
        "call_id": "c1", "call_status": "ended", "transcript": "Agent: Hello", "duration_ms": 65000,
        "start_timestamp": 1796459527000, "end_timestamp": 1796459592000,
        "call_analysis": {"call_summary": "Told student the application is pending."}}},
        separators=(",", ":"))
    sig = symmetric["sign"](body, "test_key")
    r = c.post("/webhooks/retell", content=body.encode(), headers={"x-retell-signature": sig})
    assert r.status_code == 204
    table, changes = db.updates[0]
    assert table == "call_logs" and changes["status"] == "completed"
    assert changes["duration_seconds"] == 65 and "pending" in changes["summary"]
    get_settings.cache_clear()
