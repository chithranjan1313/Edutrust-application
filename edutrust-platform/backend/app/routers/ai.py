from fastapi import APIRouter, Depends

from app.deps import get_current_user
from app.models.schemas import (
    AiChatRequest, AiChatResponse, ChatMessage, SOPDraft, SOPGenerateRequest, User,
)
from app.services import ai_engine
from app.store import new_id, now_iso
from app.db.hybrid_store import hybrid_store as store

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/chat", response_model=AiChatResponse)
def chat(payload: AiChatRequest, current_user: User = Depends(get_current_user)):
    profile = store.get_profile(current_user.id)
    known = profile.model_dump()
    history = [m.model_dump() for m in payload.history]

    extracted = ai_engine.extract_fields(payload.message, known)
    if extracted:
        store.update_profile(current_user.id, extracted)

    reply_text = ai_engine.build_reply(history, known, extracted)
    escalate = ai_engine.should_escalate(history, payload.message)

    merged = {**known, **extracted}
    message = ChatMessage(
        id=new_id("msg"),
        role="assistant",
        content=reply_text,
        createdAt=now_iso(),
        extractedFields=extracted or None,
    )

    return AiChatResponse(
        message=message,
        extractedFields=extracted,
        profileComplete=ai_engine.next_missing_field(merged) is None,
        suggestedEscalation=escalate,
    )


@router.post("/generate-sop", response_model=SOPDraft)
def generate_sop(payload: SOPGenerateRequest, current_user: User = Depends(get_current_user)):
    profile = store.get_profile(current_user.id)
    uni = None
    if payload.universityId:
        uni = next((u for u in store.list_universities() if u.id == payload.universityId), None)

    course = (profile.preferredCourses or ["your chosen field"])[0]
    country = (profile.preferredCountries or ["your target country"])[0]
    uni_name = uni.name if uni else "the university"

    content = (
        f"Statement of Purpose — {profile.fullName or 'Candidate'}\n\n"
        f"I am writing to express my interest in pursuing {course} at {uni_name} in {country}. "
        f"With a strong academic foundation ({profile.cgpa or 'N/A'} CGPA) and a clear focus on "
        f"{course}, I am confident this program aligns with my long-term goals.\n\n"
    )
    if payload.experience:
        content += f"{payload.experience.strip()}\n\n"
    if payload.goals:
        content += f"Looking ahead, {payload.goals.strip()}\n\n"
    content += (
        "[This is an AI-generated draft. Personalize it with specific achievements, projects, "
        "and motivations before submitting.]"
    )

    existing = store.list_sops(current_user.id)
    version = len(existing) + 1
    sop = SOPDraft(
        id=new_id("sop"),
        userId=current_user.id,
        universityId=payload.universityId,
        content=content,
        version=version,
        similarityScore=8,  # mock plagiarism-check result, well under the 15% threshold
        status="Draft",
        createdAt=now_iso(),
    )
    store.add_sop(current_user.id, sop)
    return sop


@router.post("/summarize-preferences")
def summarize_preferences(current_user: User = Depends(get_current_user)):
    profile = store.get_profile(current_user.id)
    return {
        "summary": {
            "countries": profile.preferredCountries or [],
            "courses": profile.preferredCourses or [],
            "budget": f"{profile.budgetCurrency or ''} {profile.budgetMin or '?'}–{profile.budgetMax or '?'}".strip(),
            "intake": profile.preferredIntake or "Not specified",
            "academicStanding": f"CGPA {profile.cgpa or 'N/A'}, {profile.activeBacklogs or 0} active backlog(s)",
        }
    }
