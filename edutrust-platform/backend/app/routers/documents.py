from fastapi import APIRouter, Depends, HTTPException, status

from app.deps import get_current_user
from app.models.schemas import AppNotification, DocumentUploadRequest, StudentDocument, User
from app.store import new_id, now_iso
from app.db.hybrid_store import hybrid_store as store

router = APIRouter(prefix="/documents", tags=["documents"])

MAX_SIZE_BYTES = 1 * 1024 * 1024  # 1 MB, per the EduTrust spec (§4.2)


def _band_for(size_bytes: int) -> tuple[str, str]:
    # Simplified tiered ('band') check per §4.14 — production version runs
    # a real quality/completeness rubric, not just file size.
    if size_bytes < 200_000:
        return "A", "Verified"
    if size_bytes < 800_000:
        return "B", "Pending Verification"
    return "C", "Rejected"


@router.get("", response_model=list[StudentDocument])
def list_documents(current_user: User = Depends(get_current_user)):
    return store.list_documents(current_user.id)


@router.post("/upload", response_model=StudentDocument)
def upload_document(payload: DocumentUploadRequest, current_user: User = Depends(get_current_user)):
    if payload.sizeBytes > MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds the 1 MB limit",
        )

    band, doc_status = _band_for(payload.sizeBytes)
    doc = StudentDocument(
        id=new_id("doc"),
        userId=current_user.id,
        type=payload.type,
        fileName=payload.fileName,
        uri=payload.uri,
        sizeBytes=payload.sizeBytes,
        band=band,
        status=doc_status,
        uploadedAt=now_iso(),
    )
    store.add_document(current_user.id, doc)

    if doc_status == "Rejected":
        store.add_notification(
            current_user.id,
            AppNotification(
                id=new_id("notif"),
                userId=current_user.id,
                type="document_reminder",
                title="Document needs resubmission",
                body=f"{payload.fileName} was flagged (Band C). Please re-upload a clearer copy.",
                read=False,
                createdAt=now_iso(),
            ),
        )
    return doc
