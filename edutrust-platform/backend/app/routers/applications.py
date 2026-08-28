from fastapi import APIRouter, Depends, HTTPException, status

from app.deps import get_current_user
from app.models.schemas import Application, ApplicationSubmitRequest, TimelineStep, User, AppNotification
from app.store import new_id, now_iso
from app.db.hybrid_store import hybrid_store as store

router = APIRouter(prefix="/applications", tags=["applications"])


@router.get("", response_model=list[Application])
def list_applications(current_user: User = Depends(get_current_user)):
    return store.list_applications(current_user.id)


@router.post("/submit", response_model=Application)
def submit_application(payload: ApplicationSubmitRequest, current_user: User = Depends(get_current_user)):
    uni = next((u for u in store.list_universities() if u.id == payload.universityId), None)
    if not uni:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="University not found")

    ts = now_iso()
    app = Application(
        id=new_id("app"),
        userId=current_user.id,
        universityId=uni.id,
        universityName=uni.name,
        status="Submitted",
        sopId=payload.sopId,
        submittedAt=ts,
        updatedAt=ts,
        timeline=[TimelineStep(status="Submitted", at=ts, note="Application package sent to university")],
    )
    store.add_application(current_user.id, app)
    store.add_notification(
        current_user.id,
        AppNotification(
            id=new_id("notif"),
            userId=current_user.id,
            type="application_status",
            title=f"Application submitted — {uni.name}",
            body="We'll notify you as soon as there's an update.",
            read=False,
            createdAt=ts,
        ),
    )
    return app
