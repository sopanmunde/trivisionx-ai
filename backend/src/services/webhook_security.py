"""HMAC signing helpers for incoming workflow webhooks."""
import hashlib
import hmac
import time

SIGNATURE_HEADER = "X-TrivisionX-Signature"
TIMESTAMP_HEADER = "X-TrivisionX-Timestamp"
DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300


def sign_webhook_payload(secret: str, body: bytes) -> str:
    digest = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def verify_webhook_signature(secret: str, body: bytes, signature: str | None) -> bool:
    if not secret or not signature:
        return False
    expected = sign_webhook_payload(secret, body)
    return hmac.compare_digest(expected, signature.strip())


def verify_webhook_request(
    secret: str,
    body: bytes,
    signature: str | None,
    timestamp: str | None = None,
    *,
    tolerance_seconds: int = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
    require_timestamp: bool = False,
) -> tuple[bool, str]:
    """Verify webhook HMAC signature and optional anti-replay timestamp header."""
    if not secret:
        return False, "Webhook signing secret is not configured"
    if not signature:
        return False, f"Missing {SIGNATURE_HEADER} header"
    if not verify_webhook_signature(secret, body, signature):
        return False, "Invalid webhook HMAC signature"

    if timestamp is not None and timestamp.strip():
        try:
            ts_val = int(float(timestamp.strip()))
        except ValueError:
            return False, f"Invalid {TIMESTAMP_HEADER} header"
        if abs(int(time.time()) - ts_val) > max(1, tolerance_seconds):
            return False, "Expired webhook timestamp"
    elif require_timestamp:
        return False, f"Missing {TIMESTAMP_HEADER} header"

    return True, ""
