"""Eligibility is decided by fixed rules (not by AI) so the answer is always the same.

Rules for each program:
1. The program must be open (is_active).
2. Undergraduate programs need Intermediate or A-Levels (Matric alone is not enough).
3. Inter / A-Levels percentage must be at least the program's min_percentage.
4. If the program lists allowed groups, the student's group must be one of them.
"""
from typing import Any

GROUP_LABELS = {
    "pre_engineering": "Pre-Engineering",
    "pre_medical": "Pre-Medical",
    "ics": "ICS",
    "dae": "DAE",
    "commerce": "Commerce",
    "humanities": "Humanities",
    "other": "Other",
}


def _percent(obtained, total) -> float | None:
    if obtained is None or not total:
        return None
    return round(float(obtained) / float(total) * 100, 2)


def check_program(academics: dict[str, Any], program: dict[str, Any]) -> dict[str, Any]:
    reasons: list[str] = []
    eligible = True

    if not program.get("is_active", True):
        eligible = False
        reasons.append("Admissions for this program are closed.")

    level = academics.get("highest_education")
    inter_pct = academics.get("inter_percentage")
    if inter_pct is None:
        inter_pct = _percent(academics.get("inter_marks_obtained"), academics.get("inter_total_marks"))

    if level == "matric" or inter_pct is None:
        eligible = False
        reasons.append("Intermediate or A-Levels result is required for this program.")
    else:
        min_pct = float(program.get("min_percentage") or 0)
        if inter_pct < min_pct:
            eligible = False
            reasons.append(f"Your Inter percentage is {inter_pct:.2f}%, but at least {min_pct:.2f}% is required.")
        else:
            reasons.append(f"Your Inter percentage {inter_pct:.2f}% meets the minimum {min_pct:.2f}%.")

        allowed = program.get("allowed_groups") or []
        group = academics.get("inter_group")
        if allowed:
            names = ", ".join(GROUP_LABELS.get(g, g) for g in allowed)
            if group not in allowed:
                eligible = False
                reasons.append(f"This program accepts {names}; your group is {GROUP_LABELS.get(group, group or 'not given')}.")
            else:
                reasons.append(f"Your group {GROUP_LABELS.get(group, group)} is accepted.")

    if program.get("required_subjects"):
        reasons.append("Required subjects: " + ", ".join(program["required_subjects"]) + ".")

    return {
        "program_id": program.get("id"),
        "program_name": program.get("name"),
        "department": program.get("department"),
        "min_percentage": program.get("min_percentage"),
        "eligible": eligible,
        "reasons": reasons,
    }


def check_all(academics: dict[str, Any], programs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    results = [check_program(academics, p) for p in programs]
    return sorted(results, key=lambda r: (not r["eligible"], r["program_name"] or ""))
