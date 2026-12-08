"""API tests with a fake database, so they run without Supabase or Gemini keys."""
from fastapi.testclient import TestClient

from app.auth import CurrentUser, get_current_user
from app.db import get_db
from app.main import app


class FakeQuery:
    def __init__(self, data):
        self._data = data
        self.count = len(data)

    def __getattr__(self, _name):  # select, eq, order, limit, gte, or_ ... all chain
        return lambda *a, **k: self

    def execute(self):
        return self

    @property
    def data(self):
        return self._data


class FakeDB:
    def __init__(self, tables):
        self.tables = tables
        self.inserted = []

    def table(self, name):
        db = self

        class T(FakeQuery):
            def insert(self, row):
                db.inserted.append((name, row))
                rows = row if isinstance(row, list) else [row]
                return FakeQuery([{"id": "new", **r} for r in rows])

        return T(self.tables.get(name, []))


PROGRAMS = [{"id": "11111111-1111-1111-1111-111111111111", "name": "BS Computer Science",
             "department": "Computing", "min_percentage": 50, "allowed_groups": ["ics"],
             "required_subjects": [], "is_active": True}]
ACADEMICS = [{"student_id": "s1", "highest_education": "intermediate", "inter_group": "ics",
              "inter_percentage": 72.5}]


def client_as(role: str | None, tables=None):
    app.dependency_overrides.clear()
    db = FakeDB(tables or {})
    app.dependency_overrides[get_db] = lambda: db
    if role:
        app.dependency_overrides[get_current_user] = lambda: CurrentUser(id="s1", email="a@b.c", role=role)
    return TestClient(app), db


def test_health():
    c, _ = client_as(None)
    assert c.get("/health").json() == {"status": "ok"}


def test_login_required():
    c, _ = client_as(None)
    assert c.get("/student/dashboard").status_code == 401
    assert c.get("/admin/dashboard").status_code == 401


def test_student_cannot_open_admin():
    c, _ = client_as("student")
    assert c.get("/admin/dashboard").status_code == 403
    assert c.get("/admin/applications").status_code == 403


def test_admin_cannot_use_student_screens():
    c, _ = client_as("admin")
    assert c.get("/student/eligibility").status_code == 403


def test_admin_dashboard():
    c, _ = client_as("admin", {"applications": [{"id": 1}, {"id": 2}]})
    r = c.get("/admin/dashboard")
    assert r.status_code == 200 and r.json()["applications"] == 2


def test_eligibility_and_apply():
    c, db = client_as("student", {"programs": PROGRAMS, "student_academics": ACADEMICS})
    r = c.get("/student/eligibility")
    assert r.status_code == 200 and r.json()["results"][0]["eligible"] is True
    r = c.post("/student/applications", json={"program_id": PROGRAMS[0]["id"]})
    assert r.status_code == 201
    assert db.inserted[0][0] == "applications"


def test_apply_blocked_when_not_eligible():
    low = [{**ACADEMICS[0], "inter_percentage": 40}]
    c, db = client_as("student", {"programs": PROGRAMS, "student_academics": low})
    r = c.post("/student/applications", json={"program_id": PROGRAMS[0]["id"]})
    assert r.status_code == 422
    assert db.inserted == []


def test_signup_rejects_bad_cnic():
    c, _ = client_as(None)
    r = c.post("/auth/signup/student", json={
        "full_name": "Ali Khan", "email": "ali@example.com", "phone": "03001234567", "cnic": "123",
        "password": "secret123", "academics": {"highest_education": "matric",
                                               "matric_marks_obtained": 900, "matric_total_marks": 1100}})
    assert r.status_code == 422


def test_public_programs():
    c, _ = client_as(None, {"programs": PROGRAMS})
    assert c.get("/programs?q=computer").json()[0]["name"] == "BS Computer Science"


def test_top_questions():
    rows = [{"content": "Fee for BBA?"}, {"content": "fee for bba"}, {"content": "Hostel?"}]
    c, _ = client_as("admin", {"chat_history": rows})
    r = c.get("/admin/top-questions")
    assert r.status_code == 200
    assert r.json()[0] == {"question": "Fee for BBA?", "count": 2}


def test_admin_otp_rejects_bad_code():
    c, _ = client_as(None)
    assert c.post("/auth/admin/otp/verify", json={"email": "a@b.co", "code": "12ab"}).status_code == 422


def test_admin_otp_send_hides_non_admins():
    c, _ = client_as(None, {"profiles": []})
    r = c.post("/auth/admin/otp/send", json={"email": "someone@example.com"})
    assert r.status_code == 200 and "If this email" in r.json()["message"]


def test_admin_link_send_uses_implicit_flow_and_redirect(monkeypatch):
    from app.routers import auth as auth_router

    calls = {}

    class FakeAuth:
        def sign_in_with_otp(self, payload):
            calls["payload"] = payload

    class FakeAnon:
        auth = FakeAuth()

    def fake_anon(implicit=False):
        calls["implicit"] = implicit
        return FakeAnon()

    monkeypatch.setattr(auth_router, "new_anon_client", fake_anon)
    c, _ = client_as(None, {"profiles": [{"id": "a1", "email": "boss@indus.edu.pk", "role": "admin"}]})
    r = c.post("/auth/admin/otp/send", json={"email": "boss@indus.edu.pk"})
    assert r.status_code == 200
    assert calls["implicit"] is True
    opts = calls["payload"]["options"]
    assert opts["should_create_user"] is False
    assert opts["email_redirect_to"].endswith("/admin/magic")


def test_chat_saves_both_messages_with_sources(monkeypatch):
    # Supabase fills missing columns in a multi-row insert with NULL, not the default,
    # so every row must carry the same keys (chat_history.sources is NOT NULL).
    from app.services import rag
    monkeypatch.setattr(rag, "answer", lambda db, q, h=None: {"answer": "Fee is PKR 8,500 per credit hour.", "sources": []})
    c, db = client_as("student")
    r = c.post("/student/chat", json={"message": "BSCS fee?"})
    assert r.status_code == 200, r.text
    (name, rows), = [i for i in db.inserted if i[0] == "chat_history"]
    assert [set(row) for row in rows] == [set(rows[0])] * 2
    assert all(row["sources"] is not None for row in rows)


def test_ai_errors_become_clear_503():
    import pytest
    from fastapi import HTTPException
    from app.services import llm

    def boom():
        raise RuntimeError("404 NOT_FOUND models/old-model")

    with pytest.raises(HTTPException) as e:
        llm._with_retry(boom)
    assert e.value.status_code == 503 and "old-model" in e.value.detail


def test_admin_applications_show_eligibility():
    app_row = {"id": "a1", "status": "pending", "created_at": "2026-12-08T00:00:00Z",
               "student": {"full_name": "Ali", "academics": [ACADEMICS[0]]},
               "program": PROGRAMS[0], "documents": []}
    c, _ = client_as("admin", {"applications": [app_row],
                               "required_documents": [{"program_id": None}, {"program_id": PROGRAMS[0]["id"]}]})
    r = c.get("/admin/applications")
    assert r.status_code == 200
    row = r.json()[0]
    assert row["eligibility"]["eligible"] is True
    assert row["required_documents"] == 2


def test_no_upload_after_decision():
    c, _ = client_as("student", {"applications": [{"id": "a1", "status": "approved"}]})
    r = c.post("/student/applications/11111111-1111-1111-1111-111111111111/documents",
               files={"file": ("x.pdf", b"%PDF-1.4 test", "application/pdf")})
    assert r.status_code == 409


def test_system_status_lists_checks():
    c, _ = client_as("admin", {"rag_sources": [{"id": 1}]})
    r = c.get("/admin/system-status")
    assert r.status_code == 200
    assert {x["label"] for x in r.json()} >= {"Database", "Knowledge Base"}


def test_admin_catalogue_list():
    c, _ = client_as("admin", {"scholarships": [{"id": "x", "name": "Merit", "is_active": False}]})
    assert c.get("/admin/scholarships").json()[0]["name"] == "Merit"
    c, _ = client_as("student")
    assert c.get("/admin/scholarships").status_code == 403


def test_resend_verification_never_reveals_account(monkeypatch):
    import app.routers.auth as auth_router

    class Anon:
        class auth:  # noqa: N801
            @staticmethod
            def resend(_):
                raise RuntimeError("user not found")

    monkeypatch.setattr(auth_router, "new_anon_client", lambda implicit=False: Anon)
    c, _ = client_as(None)
    r = c.post("/auth/resend-verification", json={"email": "nobody@example.com"})
    assert r.status_code == 200 and "new link" in r.json()["message"]


def test_signup_needs_only_name_email_password(monkeypatch):
    import app.routers.auth as auth_router

    class Res:
        class user:  # noqa: N801
            id = "u1"

    class Anon:
        class auth:  # noqa: N801
            @staticmethod
            def sign_up(_):
                return Res

    monkeypatch.setattr(auth_router, "new_anon_client", lambda implicit=False: Anon)
    c, db = client_as(None)
    r = c.post("/auth/signup/student", json={"full_name": "Ali Khan", "email": "ali@example.com", "password": "abcd1234"})
    assert r.status_code == 201
    assert not [t for t, _ in db.inserted if t == "student_academics"]


def test_student_saves_marks_in_profile():
    c, _ = client_as("student", {"student_academics": [ACADEMICS[0]]})
    r = c.put("/auth/me/academics", json={"highest_education": "intermediate", "inter_group": "dae",
                                          "matric_marks_obtained": 900, "matric_total_marks": 1100,
                                          "inter_marks_obtained": 700, "inter_total_marks": 1100})
    assert r.status_code == 200
    bad = c.put("/auth/me/academics", json={"highest_education": "intermediate", "inter_group": "ics",
                                            "matric_marks_obtained": 1200, "matric_total_marks": 1100,
                                            "inter_marks_obtained": 700, "inter_total_marks": 1100})
    assert bad.status_code == 422
    c, _ = client_as("admin")
    assert c.put("/auth/me/academics", json={"highest_education": "matric", "matric_marks_obtained": 1,
                                             "matric_total_marks": 2}).status_code == 403


def test_voice_call_only_for_students():
    c, _ = client_as("admin")
    assert c.post("/student/voice-call").status_code == 403
    c, _ = client_as(None)
    assert c.post("/student/voice-call").status_code == 401


def test_cors_allows_every_method_the_api_uses():
    c, _ = client_as(None)
    for method in ("PUT", "PATCH", "DELETE"):
        r = c.options("/auth/me/academics", headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": method,
                                                     "Access-Control-Request-Headers": "content-type,authorization"})
        assert r.status_code == 200, method
