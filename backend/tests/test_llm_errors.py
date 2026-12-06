"""Tests for LLM provider error classification and key shape validation."""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from core.llm_errors import (
    classify_llm_error,
    is_auth_error,
    key_is_plausible,
    provider_error_message,
    provider_switch_reason,
    validate_api_key,
)


def test_classifies_auth_errors():
    exc = RuntimeError("401 Unauthorized: API key not valid")
    assert classify_llm_error(exc) == "auth"
    assert is_auth_error(exc) is True
    assert provider_switch_reason(exc) == "Authentication failed"


def test_classifies_tier_errors_before_auth():
    exc = RuntimeError(
        '403 {"type":"tier_not_allowed","message":"This model is not available in your subscription tier"}'
    )
    assert classify_llm_error(exc) == "tier"
    assert "plan" in provider_error_message(exc).lower()


def test_classifies_quota_and_unavailable():
    assert classify_llm_error(RuntimeError("429 quota exceeded")) == "quota"
    assert classify_llm_error(RuntimeError("503 service unavailable")) == "unavailable"


def test_provider_error_message_does_not_echo_key():
    secret = "sk-super-secret-value-1234567890"
    message = provider_error_message(RuntimeError(f"401 invalid api key {secret}"))
    assert secret not in message
    assert "authentication failed" in message.lower()


def test_rejects_google_oauth_tokens():
    problem = validate_api_key("google", "ya29.a0AfH6SMBxyz123token")
    assert problem is not None
    assert "oauth" in problem.lower()
    assert key_is_plausible("google", "ya29.a0AfH6SMBxyz123token") is False


def test_rejects_placeholder_and_short_keys():
    assert validate_api_key("cohere", "test-key") is not None
    assert validate_api_key("groq", "   ") is not None
    assert validate_api_key("openai", "sk-short") is not None


def test_accepts_well_formed_google_api_key():
    key = "AIza" + "a" * 35
    assert validate_api_key("google", key) is None
    assert key_is_plausible("google", key) is True


def test_rejects_quoted_or_whitespaced_keys():
    assert validate_api_key("groq", '"gsk_abcdefghijklmnop"') is not None
    assert validate_api_key("groq", "gsk_abc defghijklmnop") is not None
