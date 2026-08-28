from fastapi import APIRouter, Depends, HTTPException, status

from app.deps import get_current_user
from app.models.schemas import AppNotification, User
from app.db.hybrid_store import hybrid_store as store

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=list[AppNotification])
def list_notifications(current_user: User = Depends(get_current_user)):
    return store.list_notifications(current_user.id)


@router.patch("/{notif_id}/read", response_model=AppNotification)
def mark_read(notif_id: str, current_user: User = Depends(get_current_user)):
    updated = store.mark_notification_read(current_user.id, notif_id)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    return updated
