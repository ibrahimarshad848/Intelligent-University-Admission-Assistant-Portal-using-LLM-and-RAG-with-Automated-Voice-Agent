"""Reminder email 30 min after a student's last chat / call."""
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.config import get_settings
from app.db import get_db
from app.main import app
from app.services import mailer, reminders

NOW = datetime.now(timezone.utc)


class DB:
    def __init__(self, tables):
        self.tables, self.inserts, self.updates = tables, [], []

    def table(self, name):
        db = self

        class Q:
            def __init__(self):
                self._filters = {}

            def eq(self, k, v):
                self._filters[k] = v
                return self

            def insert(self, row):
                db.inserts.append((name, row))
                return self

            def update(self, ch):
                db.updates.append((name, ch))
                return self

            def __getattr__(self, _):
                return lambda *a, **k: self

            def execute(self):
                rows = db.tables.get(name, [])
                rows = [r for r in rows if all(r.get(k, v) == v for k, v in self._filters.items() if k != "role" or name != "chat_history")]
                return SimpleNamespace(data=rows)
        return Q()


def _setup(monkeypatch, tables):
    monkeypatch.setenv("SMTP_USER", "me@gmail.com")
    monkeypatch.setenv("SMTP_PASSWORD", "x")
    get_settings.cache_clear()
    sent = []
    monkeypatch.setattr(mailer, "send", lambda db, to, sub, body, kind: sent.append((to, kind, body)) or True)
    return DB(tables), sent


def _base(minutes_ago, **extra):
    t = {
        "chat_history": [{"student_id": "s1", "content": "BSCS ki fee kitni hai?",
                          "created_at": (NOW - timedelta(minutes=minutes_ago)).isoformat()}],
        "call_logs": [], "student_reminders": [], "applications": [],
        "profiles": [{"id": "s1", "full_name": "Ali Khan", "email": "ali@x.com", "role": "student", "email_reminders": True}],
    }
    t.update(extra)
    return t


def test_sends_once_after_delay(monkeypatch):
    db, sent = _setup(monkeypatch, _base(35))
    assert reminders.run(db)["sent"] == 1
    to, kind, body = sent[0]
    assert to == "ali@x.com" and kind == "reminder" and "BSCS ki fee" in body and "unsubscribe" in body
    assert db.inserts[-1][0] == "student_reminders"
    get_settings.cache_clear()


def test_not_before_delay_and_not_twice_and_not_if_applied(monkeypatch):
    db, sent = _setup(monkeypatch, _base(10))
    reminders.run(db)
    assert sent == []
    act = (NOW - timedelta(minutes=40)).isoformat()
    db, sent = _setup(monkeypatch, _base(40, student_reminders=[{"student_id": "s1", "activity_at": act,
                                                                   "sent_at": NOW.isoformat()}]))
    db.tables["chat_history"][0]["created_at"] = act
    reminders.run(db)
    assert sent == []
    db, sent = _setup(monkeypatch, _base(40, applications=[{"id": "a1", "student_id": "s1"}]))
    reminders.run(db)
    assert sent == []
    db, sent = _setup(monkeypatch, _base(40))
    db.tables["profiles"][0]["email_reminders"] = False
    reminders.run(db)
    assert sent == []
    get_settings.cache_clear()


def test_unsubscribe_link(monkeypatch):
    db = DB({})
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = lambda: db
    c = TestClient(app)
    assert c.get("/reminders/unsubscribe", params={"u": "s1", "t": "bad"}).status_code == 400
    r = c.get("/reminders/unsubscribe", params={"u": "s1", "t": reminders.unsubscribe_token("s1")})
    assert r.status_code == 200 and ("profiles", {"email_reminders": False}) in db.updates
    app.dependency_overrides.clear()
