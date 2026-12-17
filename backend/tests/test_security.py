"""Security tests (OWASP-style): access control on every route, token checks, SSRF guard,
upload checks, injection inputs, headers, CORS, rate limits and password rules.

Runs with a fake database, so no keys are needed: `pytest tests/test_security.py -v`.
"""
import io
import re

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.auth import get_current_user
from app.db import get_db
from app.main import app
from app.ratelimit import limit
from app.services import text_extract
from app.validators import check_password
from tests.test_api import FakeDB, client_as

UUID = "11111111-1111-1111-1111-111111111111"


def _routes(prefix: str):
    """Every API route under a prefix (from the OpenAPI schema), with path parameters filled in."""
    out = []
    for path, ops in app.openapi()["paths"].items():
        if path.startswith(prefix):
            for m in ops:
                out.append((m.upper(), re.sub(r"\{[^}]+\}", UUID, path)))
    return out


STUDENT_ROUTES = _routes("/student")
ADMIN_ROUTES = _routes("/admin")


def test_route_inventory_is_not_empty():
    assert len(STUDENT_ROUTES) >= 8 and len(ADMIN_ROUTES) >= 25


@pytest.mark.parametrize("method,path", STUDENT_ROUTES + ADMIN_ROUTES)
def test_every_private_route_needs_login(method, path):
    c, _ = client_as(None)
    r = c.request(method, path, json={})
    assert r.status_code == 401, (method, path, r.status_code)


@pytest.mark.parametrize("method,path", ADMIN_ROUTES)
def test_student_token_is_refused_on_every_admin_route(method, path):
    c, _ = client_as("student")
    r = c.request(method, path, json={})
    assert r.status_code == 403, (method, path, r.status_code)


class _BadAuth:
    def get_user(self, _token):
        raise ValueError("invalid JWT")


def test_forged_or_expired_token_is_refused():
    app.dependency_overrides.clear()
    db = FakeDB({})
    db.auth = _BadAuth()
    app.dependency_overrides[get_db] = lambda: db
    c = TestClient(app)
    for token in ("abc", "eyJhbGciOiJub25lIn0.eyJyb2xlIjoiYWRtaW4ifQ.", "expired.jwt.token"):
        r = c.get("/admin/dashboard", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 401


@pytest.mark.parametrize("url", [
    "http://127.0.0.1/admin", "http://localhost:8000", "http://169.254.169.254/latest/meta-data/",
    "http://10.0.0.5/", "http://192.168.1.1/", "http://[::1]/", "file:///etc/passwd",
    "ftp://example.com/x", "gopher://127.0.0.1:6379/_",
])
def test_ssrf_guard_blocks_private_and_odd_links(url):
    with pytest.raises(HTTPException) as e:
        text_extract.check_public_url(url)
    assert e.value.status_code == 400


def _upload(content: bytes, ctype: str, name="doc.pdf"):
    c, db = client_as("student", {"applications": [{"id": UUID, "status": "pending"}]})
    return c.post(f"/student/applications/{UUID}/documents", files={"file": (name, content, ctype)}), db


def test_upload_rejects_wrong_file_type():
    r, db = _upload(b"MZ\x90\x00 fake exe", "application/x-msdownload", "virus.exe")
    assert r.status_code == 400 and db.inserted == []


def test_upload_rejects_renamed_file():
    r, db = _upload(b"<html><script>alert(1)</script>", "application/pdf", "fake.pdf")
    assert r.status_code == 400 and "not a real" in r.json()["detail"] and db.inserted == []


def test_upload_rejects_oversize_file():
    big = b"%PDF-1.4\n" + b"0" * (5 * 1024 * 1024)
    r, db = _upload(big, "application/pdf")
    assert r.status_code == 400 and "larger" in r.json()["detail"] and db.inserted == []


@pytest.mark.parametrize("q", ["' OR 1=1;--", "\"; DROP TABLE programs;--", "<script>alert(1)</script>",
                               "../../etc/passwd", "%00", "a" * 5000])
def test_injection_inputs_are_handled_safely(q):
    c, _ = client_as(None, {"programs": []})
    r = c.get("/programs", params={"q": q})
    assert r.status_code in (200, 422)
    assert "<script>" not in r.text and "Traceback" not in r.text


def test_bad_ids_are_rejected_before_the_database():
    c, _ = client_as(None, {"programs": []})
    assert c.get("/programs/1 OR 1=1").status_code == 422


def test_security_headers_on_every_response():
    c, _ = client_as(None)
    for path in ("/health", "/student/dashboard", "/no-such-page"):
        h = c.get(path).headers
        assert h["x-content-type-options"] == "nosniff"
        assert h["x-frame-options"] == "DENY"
        assert h["referrer-policy"] == "no-referrer"


def test_cors_refuses_unknown_websites():
    c, _ = client_as(None)
    r = c.get("/health", headers={"Origin": "https://evil.example.com"})
    assert "access-control-allow-origin" not in r.headers
    r = c.options("/student/chat", headers={"Origin": "https://evil.example.com",
                                            "Access-Control-Request-Method": "POST"})
    assert r.headers.get("access-control-allow-origin") != "https://evil.example.com"


def test_errors_do_not_leak_internals():
    def boom():
        raise RuntimeError("SECRET_KEY=abc123 at /var/task/app.py line 9")
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = boom
    r = TestClient(app, raise_server_exceptions=False).get("/programs")
    assert r.status_code == 500
    assert "abc123" not in r.text and "Traceback" not in r.text


class _LimitedDB(FakeDB):
    def rpc(self, *_a, **_k):
        class R:
            def execute(self):
                class D:
                    data = False
                return D()
        return R()


def test_rate_limit_returns_429_when_limit_reached():
    with pytest.raises(HTTPException) as e:
        limit(_LimitedDB({}), "login-ip:1.2.3.4", 20, 900)
    assert e.value.status_code == 429


def test_login_is_rate_limited():
    app.dependency_overrides.clear()
    app.dependency_overrides[get_db] = lambda: _LimitedDB({})
    r = TestClient(app).post("/auth/login", json={"email": "a@example.com", "password": "Wrong-pass1"})
    assert r.status_code == 429


@pytest.mark.parametrize("pw", ["short1", "allletters", "12345678", ""])
def test_weak_passwords_are_refused(pw):
    with pytest.raises(ValueError):
        check_password(pw)


def test_strong_password_is_accepted():
    assert check_password("Admission2026") == "Admission2026"


def test_student_cannot_read_other_students_application():
    # the query is always filtered by the logged-in student's id, so another id finds nothing
    c, _ = client_as("student", {"applications": []})
    r = c.post(f"/student/applications/{UUID}/documents",
               files={"file": ("x.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")})
    assert r.status_code == 404
