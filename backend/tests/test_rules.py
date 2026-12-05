import pytest
from pydantic import ValidationError

from app.schemas import StudentSignup
from app.services.chunking import chunk_text
from app.services.eligibility import check_all, check_program
from app.validators import normalize_cnic, normalize_phone

BSCS = {"id": "p1", "name": "BS Computer Science", "department": "Computing", "min_percentage": 50,
        "allowed_groups": ["pre_engineering", "ics"], "required_subjects": ["Mathematics"], "is_active": True}
BBA = {"id": "p2", "name": "BBA", "department": "Business", "min_percentage": 45,
       "allowed_groups": [], "required_subjects": [], "is_active": True}


def student(level="intermediate", group="ics", pct=None, obtained=700, total=1100):
    return {"highest_education": level, "inter_group": group, "inter_percentage": pct,
            "inter_marks_obtained": obtained, "inter_total_marks": total}


def test_cnic_and_phone():
    assert normalize_cnic("42101-1234567-1") == "4210112345671"
    assert normalize_phone("+92 300 1234567") == "03001234567"
    assert normalize_phone("0300-1234567") == "03001234567"
    with pytest.raises(ValueError):
        normalize_cnic("12345")
    with pytest.raises(ValueError):
        normalize_phone("0421234567")


def test_eligible_student():
    r = check_program(student(pct=63.64), BSCS)
    assert r["eligible"] is True


def test_low_marks_not_eligible():
    r = check_program(student(obtained=500), BSCS)  # 45.45%
    assert r["eligible"] is False
    assert any("at least 50.00%" in x for x in r["reasons"])


def test_wrong_group_not_eligible():
    r = check_program(student(group="pre_medical", pct=80), BSCS)
    assert r["eligible"] is False
    r2 = check_program(student(group="pre_medical", pct=80), BBA)  # any group
    assert r2["eligible"] is True


def test_matric_only_not_eligible():
    r = check_program({"highest_education": "matric"}, BBA)
    assert r["eligible"] is False


def test_closed_program_and_sorting():
    closed = {**BBA, "is_active": False, "name": "AAA closed"}
    results = check_all(student(pct=70), [closed, BSCS])
    assert [x["eligible"] for x in results] == [True, False]


def _signup(**over):
    data = {"full_name": "Ali Khan", "email": "ali@example.com", "phone": "0300-1234567",
            "cnic": "42101-1234567-1", "password": "secret123",
            "academics": {"highest_education": "intermediate", "inter_group": "ics",
                          "matric_marks_obtained": 900, "matric_total_marks": 1100,
                          "inter_marks_obtained": 800, "inter_total_marks": 1100}}
    data.update(over)
    return StudentSignup(**data)


def test_signup_validation():
    s = _signup()
    assert s.cnic == "4210112345671" and s.phone == "03001234567"
    with pytest.raises(ValidationError):
        _signup(password="short")
    with pytest.raises(ValidationError):
        _signup(academics={"highest_education": "intermediate", "matric_marks_obtained": 900,
                           "matric_total_marks": 1100})  # inter marks missing
    with pytest.raises(ValidationError):
        _signup(academics={"highest_education": "matric", "matric_marks_obtained": 1200,
                           "matric_total_marks": 1100})  # obtained > total


def test_chunking():
    assert chunk_text("") == []
    text = "\n".join(f"Paragraph {i} " + "word " * 60 for i in range(30))
    chunks = chunk_text(text, max_chars=1200, overlap=200)
    assert len(chunks) > 1
    assert all(len(c) <= 1400 for c in chunks)
    long_one = chunk_text("x " * 5000, max_chars=1000, overlap=100)
    assert all(len(c) <= 1100 for c in long_one)
