"""Tests for webhook signing, SSE authentication, and code sandbox guards."""
import pytest
from fastapi import HTTPException, status
from starlette.requests import Request

from api.routes import workflow_routes
from services.webhook_security import (
    SIGNATURE_HEADER,
    sign_webhook_payload,
    verify_webhook_signature,
)
from tools.code_tools import _is_safe_code


def test_webhook_signature_roundtrip_and_tamper_detection():
    signing_key = "integration-test-key"
    body = b'{"event": "push", "ref": "main"}'
    signature = sign_webhook_payload(signing_key, body)

    assert signature.startswith("sha256=")
    assert verify_webhook_signature(signing_key, body, signature) is True
    assert verify_webhook_signature(signing_key, b'{"event": "push"}', signature) is False
    assert verify_webhook_signature(signing_key, body, None) is False
    assert verify_webhook_signature(signing_key, body, "sha256=deadbeef") is False
    assert verify_webhook_signature("", body, signature) is False
    assert SIGNATURE_HEADER == "X-TrivisionX-Signature"


def test_python_sandbox_blocks_system_access():
    assert _is_safe_code("print(1 + 1)")[0] is True
    assert _is_safe_code("import os")[0] is False
    assert _is_safe_code("eval('1+1')")[0] is False
    assert _is_safe_code("().__class__.__mro__")[0] is False


def _request(headers: dict[str, str] | None = None) -> Request:
    encoded = [
        (key.lower().encode(), value.encode())
        for key, value in (headers or {}).items()
    ]
    return Request({
        "type": "http",
        "method": "GET",
        "path": "/api/workflows/wf_1/stream",
        "headers": encoded,
        "query_string": b"",
    })


async def _fake_user(value: str):
    return {"_id": "user_1", "seen": value}


@pytest.mark.asyncio
async def test_stream_auth_accepts_query_token(monkeypatch):
    monkeypatch.setattr(workflow_routes, "get_current_user", _fake_user)
    user = await workflow_routes.authenticate_stream(_request(), "jwt-value")
    assert user["seen"] == "jwt-value"


@pytest.mark.asyncio
async def test_stream_auth_accepts_bearer_header(monkeypatch):
    monkeypatch.setattr(workflow_routes, "get_current_user", _fake_user)
    request = _request({"Authorization": "Bearer header-value"})
    user = await workflow_routes.authenticate_stream(request, None)
    assert user["seen"] == "header-value"


@pytest.mark.asyncio
async def test_stream_auth_rejects_missing_credentials():
    with pytest.raises(HTTPException) as exc_info:
        await workflow_routes.authenticate_stream(_request(), None)
    assert exc_info.value.status_code == status.HTTP_401_UNAUTHORIZED
