"""Pakistani formats used in signup."""
import re

_CNIC = re.compile(r"^\d{13}$")
_PHONE = re.compile(r"^03\d{9}$")


def normalize_cnic(value: str) -> str:
    """'42101-1234567-1' or '4210112345671' -> '4210112345671'."""
    digits = re.sub(r"[\s-]", "", value or "")
    if not _CNIC.match(digits):
        raise ValueError("CNIC / B-Form must have exactly 13 digits, e.g. 42101-1234567-1")
    return digits


def normalize_phone(value: str) -> str:
    """'0300-1234567', '+92 300 1234567' or '923001234567' -> '03001234567'."""
    v = re.sub(r"[\s-]", "", value or "")
    if v.startswith("+92"):
        v = "0" + v[3:]
    elif v.startswith("92") and len(v) == 12:
        v = "0" + v[2:]
    if not _PHONE.match(v):
        raise ValueError("Mobile number must look like 03XX-XXXXXXX")
    return v


def check_password(value: str) -> str:
    if len(value) < 8 or not re.search(r"[A-Za-z]", value) or not re.search(r"\d", value):
        raise ValueError("Password must be at least 8 characters with letters and numbers")
    return value
