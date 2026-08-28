from fastapi import APIRouter, Depends

from app.deps import get_current_user
from app.models.schemas import ProfilePatch, StudentProfile, User
from app.db.hybrid_store import hybrid_store as store

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=StudentProfile)
def get_profile(current_user: User = Depends(get_current_user)):
    return store.get_profile(current_user.id)


@router.patch("", response_model=StudentProfile)
def patch_profile(payload: ProfilePatch, current_user: User = Depends(get_current_user)):
    return store.update_profile(current_user.id, payload.model_dump(exclude_unset=True))
