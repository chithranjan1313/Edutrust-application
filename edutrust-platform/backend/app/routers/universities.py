from fastapi import APIRouter, Depends

from app.deps import get_current_user
from app.models.schemas import ShortlistAddRequest, ShortlistEntry, University, User
from app.store import new_id, now_iso
from app.db.hybrid_store import hybrid_store as store

router = APIRouter(prefix="/universities", tags=["universities"])


def _score_university(uni: University, profile) -> tuple[int, list[str]]:
    # Simple rule-based matcher standing in for "AI Recommendation Engine
    # v2" from the roadmap (budget, country, course, CGPA/IELTS fit).
    score = 50
    rationale: list[str] = []

    if profile.preferredCountries and uni.country in profile.preferredCountries:
        score += 20
        rationale.append(f"Matches preferred country ({uni.country})")

    if profile.preferredCourses and any(
        c.lower() in [pc.lower() for pc in profile.preferredCourses] for c in uni.courses
    ):
        score += 15
        rationale.append("Offers your preferred course")

    if profile.cgpa is not None:
        if profile.cgpa >= uni.minCgpa:
            score += 10
            rationale.append("Your CGPA meets the requirement")
        else:
            score -= 20
            rationale.append("Your CGPA is below the typical requirement")

    if profile.englishScore is not None:
        if profile.englishScore >= uni.minEnglishScore:
            score += 5
            rationale.append("English score meets the requirement")

    if profile.budgetMax is not None and uni.tuitionPerYear <= profile.budgetMax:
        score += 10
        rationale.append("Within your budget")
    elif profile.budgetMax is not None:
        score -= 15
        rationale.append("Tuition may exceed your stated budget")

    return max(0, min(100, score)), rationale


@router.get("/recommendations", response_model=list[University])
def recommendations(current_user: User = Depends(get_current_user)):
    profile = store.get_profile(current_user.id)
    scored = []
    for uni in store.list_universities():
        match_score, rationale = _score_university(uni, profile)
        scored.append(uni.model_copy(update={"matchScore": match_score, "matchRationale": rationale}))
    scored.sort(key=lambda u: u.matchScore or 0, reverse=True)
    return scored


@router.get("/shortlist", response_model=list[ShortlistEntry])
def get_shortlist(current_user: User = Depends(get_current_user)):
    return store.get_shortlist(current_user.id)


@router.post("/shortlist", response_model=ShortlistEntry)
def add_to_shortlist(payload: ShortlistAddRequest, current_user: User = Depends(get_current_user)):
    uni = next((u for u in store.list_universities() if u.id == payload.universityId), None)
    profile = store.get_profile(current_user.id)
    rationale = _score_university(uni, profile)[1] if uni else []
    entry = ShortlistEntry(universityId=payload.universityId, addedAt=now_iso(), rationale=rationale)
    return store.add_to_shortlist(current_user.id, entry)


@router.delete("/shortlist/{university_id}")
def remove_from_shortlist(university_id: str, current_user: User = Depends(get_current_user)):
    store.remove_from_shortlist(current_user.id, university_id)
    return {"removed": university_id}
