from __future__ import annotations
import base64
import hashlib
import hmac
import json
import os
import time
from typing import Any, Dict, Optional

# ── Password hashing (PBKDF2-HMAC-SHA256, salted) ──
# Avoids a native bcrypt dependency so the mock backend installs cleanly
# everywhere. Swap for passlib[bcrypt] or argon2 in production, per the
# "Business Rules" in the technical documentation (§4.1).

_PBKDF2_ITERATIONS = 200_000


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, _PBKDF2_ITERATIONS)
    return f"{base64.b64encode(salt).decode()}${base64.b64encode(derived).decode()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_b64, hash_b64 = stored.split("$")
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(hash_b64)
        derived = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, _PBKDF2_ITERATIONS)
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


# ── Minimal JWT (HS256) ──
# Self-contained so the mock backend has zero native-crypto dependencies.
# Swap for python-jose / PyJWT + a rotated secret + refresh-token store in
# production.

SECRET_KEY = os.environ.get("EDUTRUST_JWT_SECRET", "edutrust-dev-secret-change-me")
ACCESS_TOKEN_TTL_SECONDS = 60 * 60 * 2  # 2 hours
REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30  # 30 days


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def _sign(message: str) -> str:
    signature = hmac.new(SECRET_KEY.encode(), message.encode(), hashlib.sha256).digest()
    return _b64url_encode(signature)


def create_token(payload: Dict[str, Any], ttl_seconds: int) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    body = {**payload, "iat": int(time.time()), "exp": int(time.time()) + ttl_seconds}
    segments = [
        _b64url_encode(json.dumps(header, separators=(",", ":")).encode()),
        _b64url_encode(json.dumps(body, separators=(",", ":")).encode()),
    ]
    signing_input = ".".join(segments)
    signature = _sign(signing_input)
    return f"{signing_input}.{signature}"


def decode_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        header_b64, body_b64, signature = token.split(".")
        signing_input = f"{header_b64}.{body_b64}"
        if not hmac.compare_digest(_sign(signing_input), signature):
            return None
        body = json.loads(_b64url_decode(body_b64))
        if body.get("exp", 0) < time.time():
            return None
        return body
    except Exception:
        return None


def create_access_token(user_id: str) -> str:
    return create_token({"sub": user_id, "type": "access"}, ACCESS_TOKEN_TTL_SECONDS)


def create_refresh_token(user_id: str) -> str:
    return create_token({"sub": user_id, "type": "refresh"}, REFRESH_TOKEN_TTL_SECONDS)
