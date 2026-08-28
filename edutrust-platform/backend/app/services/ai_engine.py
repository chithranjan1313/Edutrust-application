from __future__ import annotations
import re
from typing import Any, Dict, List, Optional

from app.models.schemas import StudentProfile

AGENT_NAME = "Edu"

REQUIRED_FIELDS = [
    "fullName", "highestQualification", "cgpa", "graduationYear", "activeBacklogs",
    "englishTest", "preferredCountries", "preferredCourses", "budgetMin", "budgetMax",
]

FIELD_PROMPTS: Dict[str, List[str]] = {
    "fullName": ["What should I call you?"],
    "highestQualification": ["What's your highest qualification so far — e.g. Bachelor's in Computer Science?"],
    "cgpa": ["What's your CGPA or percentage (and out of what scale, e.g. 8.2/10)?"],
    "graduationYear": ["Which year did you graduate, or which year will you graduate?"],
    "activeBacklogs": ["Do you currently have any active backlogs or pending re-exams? If so, how many?"],
    "englishTest": ["Have you taken IELTS, TOEFL, PTE, or Duolingo? If not yet, that's okay too."],
    "englishScore": ["And what score did you get on that test?"],
    "workExperienceYears": ["Do you have any full-time work experience? If so, how many years?"],
    "preferredCountries": ["Which countries are you considering — US, UK, Canada, Australia, Germany?"],
    "preferredCourses": ["What course or field would you like to pursue?"],
    "preferredIntake": ["Do you have a target intake in mind, like Fall 2027?"],
    "budgetMin": ["What's your approximate yearly budget for studying abroad?"],
    "budgetMax": ["And what's the upper limit you could stretch to?"],
}

COUNTRY_KEYWORDS = {
    "us": "United States", "usa": "United States", "united states": "United States",
    "america": "United States", "uk": "United Kingdom", "britain": "United Kingdom",
    "united kingdom": "United Kingdom", "canada": "Canada", "australia": "Australia",
    "germany": "Germany", "ireland": "Ireland", "new zealand": "New Zealand",
    "singapore": "Singapore", "france": "France",
}


def next_missing_field(profile: Dict[str, Any]) -> Optional[str]:
    for key in REQUIRED_FIELDS:
        if profile.get(key) in (None, "", []):
            return key
    for key in FIELD_PROMPTS:
        if key not in REQUIRED_FIELDS and profile.get(key) in (None, "", []):
            return key
    return None


def profile_completeness(profile: Dict[str, Any]) -> int:
    filled = [k for k in REQUIRED_FIELDS if profile.get(k) not in (None, "", [])]
    return round(len(filled) / len(REQUIRED_FIELDS) * 100)


def extract_fields(text: str, known: Dict[str, Any]) -> Dict[str, Any]:
    extracted: Dict[str, Any] = {}
    target = next_missing_field(known)
    lower = text.lower()

    if target == "fullName" and not known.get("fullName"):
        cleaned = re.sub(r"^(i'?m|my name is|this is|call me)\s+", "", text.strip(), flags=re.I)
        if 0 < len(cleaned) < 60:
            extracted["fullName"] = " ".join(w[:1].upper() + w[1:] for w in cleaned.split(" ") if w)

    if not known.get("highestQualification") and target == "highestQualification" and len(text) > 2:
        extracted["highestQualification"] = text

    if known.get("cgpa") is None:
        m = re.search(r"(\d(?:\.\d+)?)\s*(?:/|out of)\s*(\d+)", text, re.I)
        if m:
            extracted["cgpa"] = float(m.group(1))
            extracted["cgpaScale"] = float(m.group(2))
        elif target == "cgpa" or re.search(r"\b(cgpa|gpa)\b", lower):
            # Accept a bare number ("9.4"), a number in any position
            # relative to the keyword, and tolerate autocorrect mangling
            # "of" into "0f" — \b word boundaries mean a digit fused with a
            # letter (the "0" in "0f") won't match, since there's no
            # boundary between a digit and an adjacent letter.
            numbers = re.findall(r"\b\d+(?:\.\d+)?\b", text)
            if numbers:
                extracted["cgpa"] = float(numbers[-1])

    if known.get("graduationYear") is None:
        m = re.search(r"\b(20[2-3]\d)\b", text)
        if m:
            extracted["graduationYear"] = int(m.group(1))

    if known.get("activeBacklogs") is None:
        if re.search(r"no backlogs?|zero backlogs?|\bnone\b", lower) and target == "activeBacklogs":
            extracted["activeBacklogs"] = 0
        else:
            m = re.search(r"(\d+)\s*backlog", text, re.I)
            if m:
                extracted["activeBacklogs"] = int(m.group(1))
            elif target == "activeBacklogs" and text.strip().isdigit():
                extracted["activeBacklogs"] = int(text.strip())

    if known.get("englishTest") is None:
        if re.search(r"\bielts\b", lower):
            extracted["englishTest"] = "IELTS"
        elif re.search(r"\btoefl\b", lower):
            extracted["englishTest"] = "TOEFL"
        elif re.search(r"\bpte\b", lower):
            extracted["englishTest"] = "PTE"
        elif "duolingo" in lower:
            extracted["englishTest"] = "Duolingo"
        elif re.search(r"not yet|haven'?t taken|no test|none", lower):
            extracted["englishTest"] = "None"

    if known.get("englishScore") is None and target == "englishScore":
        m = re.search(r"(\d(?:\.\d+)?)", text)
        if m:
            extracted["englishScore"] = float(m.group(1))

    if known.get("workExperienceYears") is None and target == "workExperienceYears":
        m = re.search(r"(\d+(?:\.\d+)?)\s*(?:years?|yrs?)", text, re.I)
        if m:
            extracted["workExperienceYears"] = float(m.group(1))
        elif re.search(r"no experience|none|fresher", lower):
            extracted["workExperienceYears"] = 0

    if not known.get("preferredCountries"):
        found = [canon for needle, canon in COUNTRY_KEYWORDS.items() if needle in lower]
        if found:
            extracted["preferredCountries"] = list(dict.fromkeys(found))

    if not known.get("preferredCourses") and target == "preferredCourses" and len(text) > 2:
        extracted["preferredCourses"] = [s.strip() for s in re.split(r",| and ", text, flags=re.I) if s.strip()]

    if known.get("preferredIntake") is None and target == "preferredIntake":
        m = re.search(r"(fall|spring|summer|winter)\s*(20[2-3]\d)", text, re.I)
        if m:
            extracted["preferredIntake"] = f"{m.group(1).capitalize()} {m.group(2)}"

    if known.get("budgetMin") is None or known.get("budgetMax") is None:
        currency = _extract_currency(lower)
        budget_is_target = target in ("budgetMin", "budgetMax")
        if budget_is_target or currency:
            m = re.search(
                r"(\d[\d,]*)\s*(?:k|,000)?\s*(?:-|to|–)\s*[$₹£€]?\s*(\d[\d,]*)\s*(?:k|,000)?",
                text,
                re.I,
            )
            if m:
                min_v = _normalize_money(m.group(1), text)
                max_v = _normalize_money(m.group(2), text)
                if known.get("budgetMin") is None:
                    extracted["budgetMin"] = min_v
                if known.get("budgetMax") is None:
                    extracted["budgetMax"] = max_v
            elif budget_is_target:
                m2 = re.search(r"(\d[\d,]*)\s*k?", text, re.I)
                if m2:
                    val = _normalize_money(m2.group(1), text)
                    if known.get("budgetMin") is None:
                        extracted["budgetMin"] = val
                    elif known.get("budgetMax") is None:
                        extracted["budgetMax"] = val
            if currency:
                extracted["budgetCurrency"] = currency

    return extracted


def _extract_currency(lower_text: str) -> Optional[str]:
    if re.search(r"\$|usd|dollars?", lower_text):
        return "USD"
    if re.search(r"₹|inr|rupees?|lakh", lower_text):
        return "INR"
    if re.search(r"£|gbp|pounds?", lower_text):
        return "GBP"
    if re.search(r"€|eur|euros?", lower_text):
        return "EUR"
    return None


def _normalize_money(raw: str, context: str) -> float:
    num = float(raw.replace(",", ""))
    if re.search(r"\d\s*k\b", context, re.I) and num < 1000:
        return num * 1000
    return num


def should_escalate(history: List[dict], latest: str) -> bool:
    lower = latest.lower()
    if re.search(r"\b(human|real person|counsel(?:l)?or|agent|talk to someone)\b", lower):
        return True
    user_turns = [m for m in history if m.get("role") == "user"][-3:]
    if len(user_turns) == 3 and all(len(m.get("content", "").strip()) < 4 for m in user_turns):
        return True
    return False


def build_reply(history: List[dict], known: Dict[str, Any], extracted: Dict[str, Any]) -> str:
    is_first_turn = len([m for m in history if m.get("role") == "user"]) == 0
    merged = {**known, **extracted}
    next_field = next_missing_field(merged)
    parts: List[str] = []

    if is_first_turn:
        parts.append(
            f"Hi! I'm {AGENT_NAME}, your AI study-abroad counselor. "
            "I'll ask a few questions to build your profile — answer in your own words, at your own pace."
        )
    elif extracted:
        parts.append("Got it, thanks — I've noted that.")
    else:
        parts.append("Thanks for sharing that.")

    if next_field:
        parts.append(FIELD_PROMPTS[next_field][0])
    elif not is_first_turn:
        parts.append(
            "That's everything I need for a strong first profile! I can now generate university "
            "recommendations, or you can ask me anything about the process."
        )

    return " ".join(parts)
