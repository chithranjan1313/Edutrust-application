"""
WhatsApp Business Cloud API Service for EduTrust.

Handles:
- Sending OTP verification codes via WhatsApp Graph API (v21.0)
- Sending customized notifications & status updates
- Meta Webhook verification (GET challenge verification)
- Incoming Meta Webhook payload processing (POST event handling)
"""

import os
import re
import logging
from typing import Dict, Any, Optional, Tuple
import httpx
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("edutrust.whatsapp")
logger.setLevel(logging.INFO)

# Configuration from environment variables
PROVIDER = os.getenv("PROVIDER", "WHATSAPP")
WHATSAPP_ACCESS_TOKEN = os.getenv("WHATSAPP_ACCESS_TOKEN", "").strip()
WHATSAPP_BUSINESS_PHONE_NUMBER_ID = os.getenv("WHATSAPP_BUSINESS_PHONE_NUMBER_ID", "1097416893464116").strip()
WHATSAPP_TEST_PHONE_NUMBER_ID = os.getenv("WHATSAPP_TEST_PHONE_NUMBER_ID", "1176133525584040").strip()
WHATSAPP_BUSINESS_PHONE_NUMBER = os.getenv("WHATSAPP_BUSINESS_PHONE_NUMBER", "+917411952525").strip()
WHATSAPP_TEST_PHONE_NUMBER = os.getenv("WHATSAPP_TEST_PHONE_NUMBER", "+15556656397").strip()
WHATSAPP_BUSINESS_WABA_ID = os.getenv("WHATSAPP_BUSINESS_WABA_ID", "1312656237246811").strip()
WHATSAPP_TEST_WABA_ID = os.getenv("WHATSAPP_TEST_WABA_ID", "1985156525441903").strip()

WEBHOOK_VERIFY_TOKEN = (
    os.getenv("WEBHOOK_VERIFY_TOKEN")
    or os.getenv("WHATSAPP_VERIFY_TOKEN")
    or "your-meta-webhook-verify-token"
).strip()
WHATSAPP_VERIFY_TOKEN = os.getenv("WHATSAPP_VERIFY_TOKEN", WEBHOOK_VERIFY_TOKEN).strip()

PUBLIC_TUNNEL_BASE = os.getenv("PUBLIC_TUNNEL_BASE", "").strip()
ENVIRONMENT = os.getenv("ENVIRONMENT", "development").strip().lower()

GRAPH_API_VERSION = os.getenv("WHATSAPP_GRAPH_API_VERSION", "v21.0").strip()
WHATSAPP_AUTH_TEMPLATE_NAME = os.getenv("WHATSAPP_AUTH_TEMPLATE_NAME", "").strip()
WHATSAPP_AUTH_TEMPLATE_LANGUAGE = os.getenv("WHATSAPP_AUTH_TEMPLATE_LANGUAGE", "en_US").strip()
BASE_URL = f"https://graph.facebook.com/{GRAPH_API_VERSION}"


def get_active_phone_number_id() -> str:
    """
    Returns the appropriate Phone Number ID.
    Prefers Business Phone Number ID, falls back to Test Phone Number ID.
    """
    return WHATSAPP_BUSINESS_PHONE_NUMBER_ID or WHATSAPP_TEST_PHONE_NUMBER_ID or "1097416893464116"


def clean_phone_for_meta(phone: str) -> str:
    """Format phone number by stripping '+' and non-digits for Meta Graph API."""
    return re.sub(r"\D", "", phone)


async def send_whatsapp_message(
    to_phone: str,
    message_text: str,
    phone_number_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Send a direct text message via Meta WhatsApp Business Cloud API.
    """
    recipient = clean_phone_for_meta(to_phone)
    active_id = phone_number_id or get_active_phone_number_id()
    url = f"{BASE_URL}/{active_id}/messages"

    headers = {
        "Authorization": f"Bearer {WHATSAPP_ACCESS_TOKEN}",
        "Content-Type": "application/json",
    }

    payload = {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": recipient,
        "type": "text",
        "text": {
            "preview_url": False,
            "body": message_text,
        },
    }

    if not WHATSAPP_ACCESS_TOKEN:
        logger.warning(
            f"[WhatsApp] No WHATSAPP_ACCESS_TOKEN set. Simulating message dispatch to {to_phone}"
        )
        return {
            "success": True,
            "simulated": True,
            "recipient": recipient,
            "message": message_text,
        }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            data = resp.json()

            if resp.is_success:
                logger.info(f"[WhatsApp] Message sent successfully to {recipient}: {data}")
                return {"success": True, "data": data, "recipient": recipient}
            else:
                logger.error(
                    f"[WhatsApp] API error (HTTP {resp.status_code}) to {recipient}: {data}"
                )
                return {
                    "success": False,
                    "status_code": resp.status_code,
                    "error": data.get("error", data),
                    "recipient": recipient,
                }
    except Exception as exc:
        logger.exception(f"[WhatsApp] Connection error sending message to {recipient}: {exc}")
        return {"success": False, "error": str(exc), "recipient": recipient}


async def send_whatsapp_otp(to_phone: str, otp_code: str) -> Dict[str, Any]:
    """
    Sends an OTP via a Meta-approved WhatsApp authentication template.
    The template must be pre-approved in Meta Business Manager before use.
    """
    if not WHATSAPP_AUTH_TEMPLATE_NAME:
        logger.error(
            "[WhatsApp] WHATSAPP_AUTH_TEMPLATE_NAME is not set. "
            "Cannot send OTP without a Meta-approved authentication template."
        )
        return {
            "success": False,
            "error": "WHATSAPP_AUTH_TEMPLATE_NAME not configured",
        }

    if not WHATSAPP_ACCESS_TOKEN:
        logger.warning(
            f"[WhatsApp] No WHATSAPP_ACCESS_TOKEN set. OTP dispatch to {to_phone} is skipped."
        )
        return {"success": False, "error": "WHATSAPP_ACCESS_TOKEN not configured"}

    recipient = clean_phone_for_meta(to_phone)
    active_id = get_active_phone_number_id()
    url = f"{BASE_URL}/{active_id}/messages"

    headers = {
        "Authorization": f"Bearer {WHATSAPP_ACCESS_TOKEN}",
        "Content-Type": "application/json",
    }

    payload = {
        "messaging_product": "whatsapp",
        "to": recipient,
        "type": "template",
        "template": {
            "name": WHATSAPP_AUTH_TEMPLATE_NAME,
            "language": {
                "code": WHATSAPP_AUTH_TEMPLATE_LANGUAGE,
            },
            "components": [
                {
                    "type": "body",
                    "parameters": [
                        {
                            "type": "text",
                            "text": otp_code,
                        }
                    ],
                }
            ],
        },
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            data = resp.json()

            if resp.is_success:
                logger.info(f"[WhatsApp] OTP template sent successfully to {recipient}.")
                return {"success": True, "data": data, "recipient": recipient}
            else:
                error_obj = data.get("error", {})
                logger.error(
                    f"[WhatsApp] Template send failed (HTTP {resp.status_code}) to {recipient}. "
                    f"Meta error code={error_obj.get('code')} message={error_obj.get('message')}"
                )
                return {
                    "success": False,
                    "status_code": resp.status_code,
                    "error": error_obj,
                    "recipient": recipient,
                }
    except httpx.TimeoutException:
        logger.error(f"[WhatsApp] Request timed out sending OTP to {recipient}.")
        return {"success": False, "error": "Request timed out", "recipient": recipient}
    except Exception as exc:
        logger.exception(f"[WhatsApp] Network error sending OTP to {recipient}: {type(exc).__name__}")
        return {"success": False, "error": "Network error", "recipient": recipient}


def verify_meta_webhook(mode: Optional[str], token: Optional[str], challenge: Optional[str]) -> Tuple[bool, Optional[str]]:
    """
    Verifies Meta Webhook subscription challenge.
    GET /webhook or GET /auth/whatsapp/webhook?hub.mode=subscribe&hub.challenge=...&hub.verify_token=...
    """
    if mode == "subscribe" and token in (WHATSAPP_VERIFY_TOKEN, WEBHOOK_VERIFY_TOKEN):
        logger.info("[WhatsApp] Webhook subscription verified successfully.")
        return True, challenge
    logger.warning(f"[WhatsApp] Webhook verification failed. Received mode={mode}, token={token}")
    return False, None


def handle_incoming_webhook_event(payload: Dict[str, Any]) -> Dict[str, Any]:
    """
    Processes incoming webhook events from Meta (messages, status updates, delivery receipts).
    """
    entries = payload.get("entry", [])
    processed_messages = []
    processed_statuses = []

    for entry in entries:
        changes = entry.get("changes", [])
        for change in changes:
            value = change.get("value", {})
            # Process received messages
            messages = value.get("messages", [])
            for msg in messages:
                from_num = msg.get("from")
                msg_type = msg.get("type")
                text_body = msg.get("text", {}).get("body") if msg_type == "text" else None
                logger.info(f"[WhatsApp Webhook] Inbound message from {from_num}: {text_body}")
                processed_messages.append({
                    "from": from_num,
                    "type": msg_type,
                    "body": text_body,
                    "timestamp": msg.get("timestamp"),
                })

            # Process message delivery statuses
            statuses = value.get("statuses", [])
            for status in statuses:
                recipient_id = status.get("recipient_id")
                msg_status = status.get("status")
                logger.info(f"[WhatsApp Webhook] Status update for {recipient_id}: {msg_status}")
                processed_statuses.append({
                    "recipient_id": recipient_id,
                    "status": msg_status,
                    "timestamp": status.get("timestamp"),
                })

    return {
        "status": "processed",
        "messages_count": len(processed_messages),
        "statuses_count": len(processed_statuses),
        "messages": processed_messages,
        "statuses": processed_statuses,
    }
