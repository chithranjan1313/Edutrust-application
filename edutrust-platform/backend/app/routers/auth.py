from fastapi import APIRouter, Depends, HTTPException, status
import re
import random
from typing import Optional
from datetime import datetime, timezone


from app.deps import get_current_user
from app.models.schemas import (
    AuthResponse,
    AuthTokens,
    LoginRequest,
    RegisterRequest,
    User,
    RequestOTPRequest,
    RequestOTPResponse,
    VerifyOTPRequest,
    VerifyOTPResponse,
    OAuthLoginRequest,
    OAuthProvidersResponse,
)
from app.services.oauth import verify_provider, list_configured_providers
from app.services.whatsapp import (
    send_whatsapp_otp,
    verify_meta_webhook,
    handle_incoming_webhook_event,
    WHATSAPP_ACCESS_TOKEN,
    WHATSAPP_BUSINESS_PHONE_NUMBER,
    WHATSAPP_TEST_PHONE_NUMBER,
    ENVIRONMENT,
)
from app.security import create_access_token, create_refresh_token, hash_password, verify_password
from app.db.hybrid_store import hybrid_store as store
from fastapi import Query, Request
from fastapi.responses import PlainTextResponse

router = APIRouter(prefix="/auth", tags=["auth"])

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_PHONE_RE = re.compile(r"^\+?[0-9]{10,15}$")


def _normalize_phone(country_code: str, phone: str) -> str:
    digits = re.sub(r"\D", "", phone)
    cc = re.sub(r"\D", "", country_code) or "91"
    if digits.startswith(cc):
        return f"+{digits}"
    return f"+{cc}{digits}"


@router.post("/register", response_model=AuthResponse)
def register(payload: RegisterRequest):
    if not _EMAIL_RE.match(payload.email):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid email address")
    if store.get_user_by_email(payload.email):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = store.create_user(payload.name, payload.email, hash_password(payload.password))
    tokens = AuthTokens(
        accessToken=create_access_token(user.id),
        refreshToken=create_refresh_token(user.id),
    )
    return AuthResponse(user=user, tokens=tokens)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest):
    user = store.get_user_by_email(payload.email)
    pwd = store.get_password_hash(user.id) if user and hasattr(store, "get_password_hash") else (
        store.passwords.get(user.id, "") if user else ""
    )
    if not user or not verify_password(payload.password, pwd):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    tokens = AuthTokens(
        accessToken=create_access_token(user.id),
        refreshToken=create_refresh_token(user.id),
    )
    return AuthResponse(user=user, tokens=tokens)


@router.get("/me", response_model=User)
def me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/request-otp", response_model=RequestOTPResponse)
async def request_otp(payload: RequestOTPRequest):
    """
    Sends WhatsApp OTP via Meta WhatsApp Cloud API using an approved authentication template.
    Returns an error if Meta rejects the request — does not silently succeed.
    """
    phone = _normalize_phone(payload.countryCode, payload.phone)
    if not _PHONE_RE.match(phone) or len(re.sub(r"\D", "", phone)) < 10:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid phone number")

    # Generate a secure 6-digit numeric OTP code
    code = f"{random.randint(100000, 999999)}"
    store.set_otp(phone, code, attempts=0)

    # Dispatch via Meta WhatsApp Business Cloud API
    wa_result = await send_whatsapp_otp(phone, code)

    if not wa_result.get("success"):
        # Clear the OTP so a retry forces a fresh code
        store.clear_otp(phone)
        error_detail = wa_result.get("error", {})
        if isinstance(error_detail, dict):
            meta_msg = error_detail.get("message", "WhatsApp delivery failed")
            meta_code = error_detail.get("code")
            detail = f"WhatsApp delivery failed: {meta_msg}" + (f" (Meta code {meta_code})" if meta_code else "")
        else:
            detail = f"WhatsApp delivery failed: {error_detail}"
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=detail)

    return RequestOTPResponse(
        success=True,
        message="OTP sent to your WhatsApp account",
        expiresInSeconds=600,
    )


@router.get("/whatsapp/webhook")
def whatsapp_webhook_verification(
    hub_mode: Optional[str] = Query(None, alias="hub.mode"),
    hub_verify_token: Optional[str] = Query(None, alias="hub.verify_token"),
    hub_challenge: Optional[str] = Query(None, alias="hub.challenge"),
):
    """
    Meta WhatsApp Webhook verification endpoint.
    Meta makes a GET request with hub.mode, hub.verify_token, and hub.challenge.
    """
    is_valid, challenge = verify_meta_webhook(hub_mode, hub_verify_token, hub_challenge)
    if is_valid and challenge:
        return PlainTextResponse(content=challenge, status_code=200)
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Verification token mismatch")


@router.post("/whatsapp/webhook")
async def whatsapp_webhook_events(request: Request):
    """
    Meta WhatsApp Webhook event receiver.
    Receives incoming messages, delivery reports, and user interaction payloads.
    """
    try:
        payload = await request.json()
    except Exception:
        payload = {}
    result = handle_incoming_webhook_event(payload)
    return {"status": "EVENT_RECEIVED", "result": result}


@router.get("/whatsapp/status")
def whatsapp_status():
    """
    Returns WhatsApp Cloud API integration configuration status.
    """
    return {
        "provider": "WHATSAPP",
        "configured": bool(WHATSAPP_ACCESS_TOKEN),
        "businessPhone": WHATSAPP_BUSINESS_PHONE_NUMBER,
        "testPhone": WHATSAPP_TEST_PHONE_NUMBER,
        "environment": ENVIRONMENT,
    }


@router.post("/verify-otp", response_model=VerifyOTPResponse)
def verify_otp(payload: VerifyOTPRequest):
    phone = _normalize_phone(payload.countryCode, payload.phone)
    record = store.get_otp(phone)

    if not record:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP expired or not requested")

    expires = datetime.fromisoformat(record["expires"])
    if datetime.now(timezone.utc) > expires:
        store.clear_otp(phone)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP expired")

    if record["attempts"] >= 3:
        store.clear_otp(phone)
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many incorrect attempts")

    if payload.otp.strip() != record["code"]:
        record["attempts"] += 1
        remaining = 3 - record["attempts"]
        if remaining <= 0:
            store.clear_otp(phone)
            raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many incorrect attempts")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid OTP. {remaining} attempts remaining",
        )

    store.clear_otp(phone)

    user = store.get_user_by_phone(phone)
    is_new = False
    if not user:
        is_new = True
        first = (payload.firstName or "").strip()
        last = (payload.lastName or "").strip()
        name = f"{first} {last}".strip() or "Student"
        user = store.create_user_phone(name, phone)
    else:
        # Existing user — optionally update name if provided
        if payload.firstName or payload.lastName:
            first = (payload.firstName or "").strip()
            last = (payload.lastName or "").strip()
            name = f"{first} {last}".strip()
            if name:
                store.update_profile(user.id, {"fullName": name})

    tokens = AuthTokens(
        accessToken=create_access_token(user.id),
        refreshToken=create_refresh_token(user.id),
    )
    return VerifyOTPResponse(user=user, tokens=tokens, isNewUser=is_new)



@router.get("/oauth/providers", response_model=OAuthProvidersResponse)
def oauth_providers():
    configured = list_configured_providers()
    if configured:
        msg = f"Configured providers: {', '.join(configured)}"
    else:
        msg = (
            "No OAuth providers configured. Set GOOGLE_CLIENT_ID, APPLE_CLIENT_ID, "
            "LINKEDIN_CLIENT_ID/SECRET, META_APP_ID/SECRET on the backend."
        )
    return OAuthProvidersResponse(configured=configured, message=msg)


@router.post("/oauth/login", response_model=VerifyOTPResponse)
async def oauth_login(payload: OAuthLoginRequest):
    """
    Exchange a provider token for EduTrust JWTs.

    Client flow:
      1. Use Expo AuthSession / native SDK to obtain idToken or accessToken
      2. POST here with provider + token
      3. Backend verifies with the provider, then issues EduTrust tokens

    Does not fake success — invalid tokens return 401; missing config returns 503.
    """
    identity = await verify_provider(
        payload.provider,
        id_token=payload.idToken,
        access_token=payload.accessToken,
    )
    name = identity.name
    if payload.firstName or payload.lastName:
        name = f"{(payload.firstName or '').strip()} {(payload.lastName or '').strip()}".strip() or name

    user, is_new = store.get_or_create_oauth_user(
        provider=identity.provider,
        provider_user_id=identity.provider_user_id,
        email=identity.email,
        name=name,
    )
    if name and user.name in ("Student", "Apple User") and name not in ("Student", "Apple User"):
        if hasattr(store, "update_user_name"):
            try:
                from app.db.repository import PostgresUserRepository
                # best-effort via profile + hybrid
                store.update_profile(user.id, {"fullName": name})
            except Exception:
                store.update_profile(user.id, {"fullName": name})
        else:
            store.update_profile(user.id, {"fullName": name})

    tokens = AuthTokens(
        accessToken=create_access_token(user.id),
        refreshToken=create_refresh_token(user.id),
    )
    return VerifyOTPResponse(user=user, tokens=tokens, isNewUser=is_new)
