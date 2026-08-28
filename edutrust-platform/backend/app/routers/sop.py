from fastapi import APIRouter, Depends, HTTPException, status

from app.deps import get_current_user
from app.models.schemas import SOPDraft, SOPUpdateRequest, User
from app.db.hybrid_store import hybrid_store as store

router = APIRouter(prefix="/sop", tags=["sop"])


@router.get("", response_model=list[SOPDraft])
def list_sops(current_user: User = Depends(get_current_user)):
    return store.list_sops(current_user.id)


@router.patch("/{sop_id}", response_model=SOPDraft)
def update_sop(sop_id: str, payload: SOPUpdateRequest, current_user: User = Depends(get_current_user)):
    updated = store.update_sop(current_user.id, sop_id, payload.content)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="SOP draft not found")
    return updated
