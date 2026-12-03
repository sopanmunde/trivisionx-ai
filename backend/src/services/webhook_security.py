"""HMAC signing helpers for incoming workflow webhooks."""
import hashlib
import hmac

SIGNATURE_HEADER = "X-TrivisionX-Signature"


def sign_webhook_payload(secret: str, body: bytes) -> str:
    digest = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def verify_webhook_signature(secret: str, body: bytes, signature: str | None) -> bool:
    if not secret or not signature:
        return False
    expected = sign_webhook_payload(secret, body)
    return hmac.compare_digest(expected, signature.strip())
