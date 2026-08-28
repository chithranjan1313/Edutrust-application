"""
OAuth provider verification for EduTrust.

Real token validation against Google, Apple, LinkedIn, and Meta.
Configure via environment variables (see docs/OTP_AND_OAUTH_BACKEND.md).

If a provider is not configured, verify_* raises HTTP 503 with a clear message.
Never invents successful auth when tokens are invalid.
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Optional

import httpx
from fastapi import HTTPException, status

# Optional JWT verify for Apple
try:
    import jwt
    from jwt import PyJWKClient
except ImportError:  # pragma: no cover
    jwt = None
    PyJWKClient = None


@dataclass
class OAuthIdentity:
    provider: str
    provider_user_id: str
    email: Optional[str]
    name: Optional[str]
    avatar_url: Optional[str] = None


def _env(key: str, default: str = "") -> str:
    return (os.getenv(key) or default).strip()


def provider_configured(provider: str) -> bool:
    p = provider.lower()
    if p == "google":
        return bool(_env("GOOGLE_CLIENT_ID"))
    if p == "apple":
        return bool(_env("APPLE_CLIENT_ID"))
    if p == "linkedin":
        return bool(_env("LINKEDIN_CLIENT_ID") and _env("LINKEDIN_CLIENT_SECRET"))
    if p in ("meta", "facebook"):
        return bool(_env("META_APP_ID"))
    return False


def list_configured_providers() -> list[str]:
    return [p for p in ("google", "apple", "linkedin", "meta") if provider_configured(p)]


async def verify_google(id_token: Optional[str] = None, access_token: Optional[str] = None) -> OAuthIdentity:
    client_id = _env("GOOGLE_CLIENT_ID")
    if not client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google OAuth is not configured. Set GOOGLE_CLIENT_ID on the backend.",
        )
    async with httpx.AsyncClient(timeout=15.0) as client:
        if id_token:
            r = await client.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": id_token},
            )
            if r.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid Google ID token")
            data = r.json()
            aud = data.get("aud")
            if aud != client_id and _env("GOOGLE_CLIENT_ID_IOS") not in (aud, "") and _env("GOOGLE_CLIENT_ID_ANDROID") not in (aud, ""):
                # Allow configured multi-client IDs
                allowed = {client_id, _env("GOOGLE_CLIENT_ID_IOS"), _env("GOOGLE_CLIENT_ID_ANDROID")} - {""}
                if aud not in allowed:
                    raise HTTPException(status_code=401, detail="Google token audience mismatch")
            return OAuthIdentity(
                provider="google",
                provider_user_id=data["sub"],
                email=data.get("email"),
                name=data.get("name") or data.get("email"),
                avatar_url=data.get("picture"),
            )
        if access_token:
            r = await client.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if r.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid Google access token")
            data = r.json()
            return OAuthIdentity(
                provider="google",
                provider_user_id=data["sub"],
                email=data.get("email"),
                name=data.get("name") or data.get("email"),
                avatar_url=data.get("picture"),
            )
    raise HTTPException(status_code=422, detail="Provide idToken or accessToken for Google")


async def verify_apple(id_token: str) -> OAuthIdentity:
    client_id = _env("APPLE_CLIENT_ID")
    if not client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Apple Sign In is not configured. Set APPLE_CLIENT_ID on the backend.",
        )
    if not jwt or not PyJWKClient:
        raise HTTPException(status_code=503, detail="PyJWT is required for Apple token verification")
    try:
        jwks_client = PyJWKClient("https://appleid.apple.com/auth/keys")
        signing_key = jwks_client.get_signing_key_from_jwt(id_token)
        data = jwt.decode(
            id_token,
            signing_key.key,
            algorithms=["RS256"],
            audience=client_id,
            issuer="https://appleid.apple.com",
        )
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid Apple identity token: {e}") from e
    return OAuthIdentity(
        provider="apple",
        provider_user_id=data["sub"],
        email=data.get("email"),
        name=data.get("email") or "Apple User",
    )


async def verify_linkedin(access_token: str) -> OAuthIdentity:
    if not provider_configured("linkedin"):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="LinkedIn OAuth is not configured. Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET.",
        )
    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(
            "https://api.linkedin.com/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if r.status_code != 200:
            # Fallback older profile endpoint
            r2 = await client.get(
                "https://api.linkedin.com/v2/me",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if r2.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid LinkedIn access token")
            data = r2.json()
            uid = data.get("id")
            name = " ".join(
                filter(
                    None,
                    [
                        (data.get("localizedFirstName") or ""),
                        (data.get("localizedLastName") or ""),
                    ],
                )
            ) or None
            return OAuthIdentity(provider="linkedin", provider_user_id=str(uid), email=None, name=name)
        data = r.json()
        return OAuthIdentity(
            provider="linkedin",
            provider_user_id=data.get("sub") or data.get("id"),
            email=data.get("email"),
            name=data.get("name"),
            avatar_url=(data.get("picture") if isinstance(data.get("picture"), str) else None),
        )


async def verify_meta(access_token: str) -> OAuthIdentity:
    app_id = _env("META_APP_ID")
    app_secret = _env("META_APP_SECRET")
    if not app_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Meta OAuth is not configured. Set META_APP_ID (and META_APP_SECRET for debug token).",
        )
    async with httpx.AsyncClient(timeout=15.0) as client:
        if app_secret:
            dbg = await client.get(
                "https://graph.facebook.com/debug_token",
                params={
                    "input_token": access_token,
                    "access_token": f"{app_id}|{app_secret}",
                },
            )
            if dbg.status_code == 200:
                payload = dbg.json().get("data") or {}
                if not payload.get("is_valid"):
                    raise HTTPException(status_code=401, detail="Invalid Meta access token")
                if str(payload.get("app_id")) != str(app_id):
                    raise HTTPException(status_code=401, detail="Meta token app_id mismatch")
        r = await client.get(
            "https://graph.facebook.com/me",
            params={"fields": "id,name,email,picture.type(large)", "access_token": access_token},
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid Meta access token")
        data = r.json()
        pic = None
        if isinstance(data.get("picture"), dict):
            pic = (data["picture"].get("data") or {}).get("url")
        return OAuthIdentity(
            provider="meta",
            provider_user_id=str(data["id"]),
            email=data.get("email"),
            name=data.get("name"),
            avatar_url=pic,
        )


async def verify_provider(
    provider: str,
    *,
    id_token: Optional[str] = None,
    access_token: Optional[str] = None,
) -> OAuthIdentity:
    p = provider.lower().strip()
    if p == "google":
        return await verify_google(id_token=id_token, access_token=access_token)
    if p == "apple":
        if not id_token:
            raise HTTPException(status_code=422, detail="Apple requires idToken")
        return await verify_apple(id_token)
    if p == "linkedin":
        if not access_token:
            raise HTTPException(status_code=422, detail="LinkedIn requires accessToken")
        return await verify_linkedin(access_token)
    if p in ("meta", "facebook"):
        if not access_token:
            raise HTTPException(status_code=422, detail="Meta requires accessToken")
        return await verify_meta(access_token)
    raise HTTPException(status_code=422, detail=f"Unsupported OAuth provider: {provider}")
