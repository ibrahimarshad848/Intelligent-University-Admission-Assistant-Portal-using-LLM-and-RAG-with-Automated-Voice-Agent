"""Leaked password check and the public cron page."""
import hashlib

import httpx
import pytest
from fastapi.testclient import TestClient

from app.db import get_db
from app.main import app
from app.services import passwords

H = hashlib.sha1(b"Password123").hexdigest().upper()


@pytest.mark.real_leak_check
def test_leaked_password_found_and_only_hash_prefix_sent(monkeypatch):
    urls = []

    def get(url, **_):
        urls.append(url)
        return httpx.Response(200, text=f"{'0' * 35}:0\r\n{H[5:]}:2400", request=httpx.Request("GET", url))
    monkeypatch.setattr(httpx, "get", get)
    assert passwords.is_leaked("Password123") is True
    assert passwords.is_leaked("a-very-unusual-pass-88") is False
    assert urls[0] == passwords.URL + H[:5]


@pytest.mark.real_leak_check
def test_leak_service_down_allows_password(monkeypatch):
    def down(*_, **__):
        raise httpx.ConnectTimeout("down")
    monkeypatch.setattr(httpx, "get", down)
    assert passwords.is_leaked("Password123") is False


class DB:
    """Empty tables. The rate limiter says no when allowed is False."""
    def __init__(self, allowed=True):
        self.allowed = allowed

    def rpc(self, *_):
        return type("R", (), {"execute": lambda s: type("D", (), {"data": self.allowed})()})()

    def table(self, _):
        return Q()


class Q:
    def __getattr__(self, name):
        if name == "execute":
            return lambda: type("D", (), {"data": []})()
        return lambda *a, **k: self


def call(db, method, url, **kw):
    app.dependency_overrides[get_db] = lambda: db
    try:
        return TestClient(app).request(method, url, **kw)
    finally:
        app.dependency_overrides.pop(get_db, None)


def test_signup_refuses_leaked_password(monkeypatch):
    monkeypatch.setattr(passwords, "is_leaked", lambda p: True)
    r = call(DB(), "POST", "/auth/signup/student", json={"full_name": "Ali Khan", "email": "a@example.com", "password": "Password123"})
    assert r.status_code == 400 and "data leak" in r.json()["detail"]


def test_keepalive_is_limited_and_shows_no_details(monkeypatch):
    monkeypatch.delenv("CRON_SECRET", raising=False)
    assert call(DB(), "GET", "/cron/keepalive").json() == {"status": "ok"}
    assert call(DB(False), "GET", "/cron/keepalive").status_code == 429
