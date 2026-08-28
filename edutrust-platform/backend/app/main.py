from typing import Optional
from fastapi import FastAPI, Request, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from app.routers import ai, applications, auth, documents, notifications, profile, sop, universities
from app.db.session import DATABASE_URL

app = FastAPI(
    title="EduTrust Backend",
    description=(
        "EduTrust AI-Powered Study Abroad backend. "
        "Uses Neon Postgres when DATABASE_URL is set; otherwise in-memory store. "
        "OAuth: Google, Apple, LinkedIn, Meta via /auth/oauth/login."
    ),
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(ai.router)
app.include_router(documents.router)
app.include_router(universities.router)
app.include_router(sop.router)
app.include_router(applications.router)
app.include_router(notifications.router)


@app.on_event("startup")
def on_startup():
    # Initialize hybrid store (connects Neon if configured)
    from app.db.hybrid_store import hybrid_store

    mode = "neon-postgres" if hybrid_store.using_postgres else "in-memory"
    print(f"[EduTrust] Storage mode: {mode}")


@app.get("/", tags=["health"])
def health():
    from app.db.hybrid_store import hybrid_store

    return {
        "status": "ok",
        "service": "edutrust-backend",
        "storage": "neon-postgres" if hybrid_store.using_postgres else "in-memory",
        "databaseConfigured": bool(DATABASE_URL),
        "whatsappEnabled": True,
    }


@app.get("/webhook", tags=["whatsapp-webhook"])
def root_webhook_verify(
    hub_mode: Optional[str] = Query(None, alias="hub.mode"),
    hub_verify_token: Optional[str] = Query(None, alias="hub.verify_token"),
    hub_challenge: Optional[str] = Query(None, alias="hub.challenge"),
):
    from app.services.whatsapp import verify_meta_webhook

    is_valid, challenge = verify_meta_webhook(hub_mode, hub_verify_token, hub_challenge)
    if is_valid and challenge:
        return PlainTextResponse(content=challenge, status_code=200)
    raise HTTPException(status_code=403, detail="Verification token mismatch")


@app.post("/webhook", tags=["whatsapp-webhook"])
async def root_webhook_events(request: Request = None):
    from fastapi import Request
    from app.services.whatsapp import handle_incoming_webhook_event

    try:
        payload = await request.json()
    except Exception:
        payload = {}
    return {"status": "EVENT_RECEIVED", "result": handle_incoming_webhook_event(payload)}

