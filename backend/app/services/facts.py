"""The portal's own tables as plain text, so the AI chat and the voice agent can answer
"which programs do you offer?", fees, scholarships, deadlines and documents.

Before this, answers came only from the indexed web pages (fee / criteria / FAQ), which do not
list the programs, so the agent said it had no information about programs.
"""
import time
from datetime import date

from supabase import Client

ABOUT_PORTAL = """ABOUT THIS PORTAL (what students can do here):
- AI Assistant: this chat answers admission questions by text or microphone.
- Voice call: yes, the portal has a calling agent. Press "Call admission agent" on the dashboard, choose Urdu or English and talk in the browser. It does not call a phone number.
- My Profile: save matric and inter marks. Check Eligibility: see which programs match the marks, with the reason.
- Apply: apply to a program from Check Eligibility, then upload documents and follow the status in My Applications.
- Programs, Fee Structure, Scholarships, Required Documents and Deadlines pages show the same data as this list.
- Emails: account verification, application decision and a reminder that can be turned off."""

_cache: dict[str, tuple[float, str]] = {}
TTL = 300  # seconds: admin edits show up within 5 minutes


def _money(v) -> str:
    try:
        return f"{float(v):,.0f}"
    except (TypeError, ValueError):
        return str(v)


def portal_facts(db: Client) -> str:
    hit = _cache.get("facts")
    if hit and time.time() - hit[0] < TTL:
        return hit[1]
    lines: list[str] = []
    progs = db.table("programs").select("id,name,code,department,degree_level,duration_years,min_percentage,"
                                        "allowed_groups,seats,description").eq("is_active", True) \
        .order("name").execute().data or []
    names = {p["id"]: p["name"] for p in progs}
    if progs:
        lines.append(f"PROGRAMS OFFERED BY INDUS UNIVERSITY ({len(progs)} in total):")
        for p in progs:
            bits = [p["name"]]
            if p.get("department"):
                bits.append(f"department: {p['department']}")
            if p.get("duration_years"):
                bits.append(f"{float(p['duration_years']):g} years")
            if p.get("min_percentage") is not None:
                bits.append(f"minimum {float(p['min_percentage']):g}% marks")
            if p.get("allowed_groups"):
                bits.append("eligible groups: " + ", ".join(p["allowed_groups"]))
            if p.get("seats"):
                bits.append(f"{p['seats']} seats")
            lines.append("- " + "; ".join(bits))
    fees = db.table("fee_structure").select("program_id,academic_year,admission_fee,semester_fee,total_fee,"
                                            "currency,notes").execute().data or []
    if fees:
        lines.append("\nFEES:")
        for f in fees:
            cur = f.get("currency") or "PKR"
            lines.append(f"- {names.get(f['program_id'], 'All programs')} ({f.get('academic_year') or ''}): "
                         f"admission {cur} {_money(f.get('admission_fee'))}, per semester {cur} "
                         f"{_money(f.get('semester_fee'))}, total {cur} {_money(f.get('total_fee'))}"
                         + (f". {f['notes']}" if f.get("notes") else ""))
    sch = db.table("scholarships").select("name,criteria,coverage_percentage,amount").eq("is_active", True) \
        .execute().data or []
    if sch:
        lines.append("\nSCHOLARSHIPS:")
        for s in sch:
            cover = f"{float(s['coverage_percentage']):g}% fee off" if s.get("coverage_percentage") else (
                f"PKR {_money(s['amount'])}" if s.get("amount") else "")
            lines.append(f"- {s['name']}" + (f" ({cover})" if cover else "") +
                         (f": {s['criteria']}" if s.get("criteria") else ""))
    dl = db.table("deadlines").select("title,event_date,program_id").gte("event_date", date.today().isoformat()) \
        .order("event_date").limit(20).execute().data or []
    if dl:
        lines.append("\nUPCOMING ADMISSION DATES (provisional: tell the student to confirm with the admissions office):")
        for d in dl:
            lines.append(f"- {d['title']}: {d['event_date']}" +
                         (f" ({names[d['program_id']]})" if d.get("program_id") in names else ""))
    docs = db.table("required_documents").select("name,is_mandatory,program_id").execute().data or []
    if docs:
        lines.append("\nREQUIRED DOCUMENTS:")
        for d in docs:
            lines.append(f"- {d['name']}" + ("" if d.get("is_mandatory", True) else " (optional)") +
                         (f" (for {names[d['program_id']]})" if d.get("program_id") in names else ""))
    lines.append("\n" + ABOUT_PORTAL)
    text = "\n".join(lines)
    _cache["facts"] = (time.time(), text)
    return text
