"""Safety tests for the opt-in response cache scaffold."""

import os
import sys
from unittest import mock

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))

from intelligence.semantic_cache import (
    CACHE_SCHEMA_VERSION,
    build_cache_key,
    is_cache_eligible,
    lookup_cached_response,
    store_cached_response,
)


def test_eligibility_rejects_unsafe_contexts():
    assert is_cache_eligible(message="hi", has_attachment=True, is_voice=False) == (
        False,
        "attachment_present",
    )
    assert is_cache_eligible(message="hi", has_attachment=False, is_voice=True) == (
        False,
        "voice_message",
    )
    assert is_cache_eligible(message="  ", has_attachment=False, is_voice=False) == (
        False,
        "empty_message",
    )
    assert is_cache_eligible(
        message="hi", has_attachment=False, is_voice=False, is_personalized=True
    ) == (False, "personalized")
    assert is_cache_eligible(
        message="hi", has_attachment=False, is_voice=False, is_time_sensitive=True
    ) == (False, "time_sensitive")
    long_message = " ".join(["word"] * 80)
    assert is_cache_eligible(
        message=long_message, has_attachment=False, is_voice=False
    ) == (False, "too_long")
    assert is_cache_eligible(
        message="what is the refund policy", has_attachment=False, is_voice=False
    ) == (True, "eligible")


def test_cache_key_is_isolated_per_user():
    key_a = build_cache_key(user_id="user-a", message="hello")
    key_b = build_cache_key(user_id="user-b", message="hello")
    assert key_a != key_b
    assert key_a == build_cache_key(user_id="user-a", message="HELLO!!!")


@pytest.mark.asyncio
async def test_lookup_requires_user_scope():
    result = await lookup_cached_response(
        user_id=None,
        message="hello",
        has_attachment=False,
        is_voice=False,
    )
    assert result is None


@pytest.mark.asyncio
async def test_lookup_validates_payload_version_and_owner():
    key = build_cache_key(user_id="user-a", message="hello")

    with mock.patch(
        "intelligence.semantic_cache.cache_get",
        new=mock.AsyncMock(
            return_value={
                "schema_version": CACHE_SCHEMA_VERSION,
                "user_id": "user-a",
                "app_version": "1",
                "response": "cached",
            }
        ),
    ):
        result = await lookup_cached_response(
            user_id="user-a",
            message="hello",
            has_attachment=False,
            is_voice=False,
            app_version="1",
        )
    assert result == "cached"

    with mock.patch(
        "intelligence.semantic_cache.cache_get",
        new=mock.AsyncMock(
            return_value={
                "schema_version": CACHE_SCHEMA_VERSION,
                "user_id": "user-b",
                "app_version": "1",
                "response": "leaked",
            }
        ),
    ):
        result = await lookup_cached_response(
            user_id="user-a",
            message="hello",
            has_attachment=False,
            is_voice=False,
            app_version="1",
        )
    assert result is None
    assert key


@pytest.mark.asyncio
async def test_lookup_rejects_wrong_version():
    with mock.patch(
        "intelligence.semantic_cache.cache_get",
        new=mock.AsyncMock(
            return_value={
                "schema_version": "old",
                "user_id": "user-a",
                "app_version": "1",
                "response": "stale",
            }
        ),
    ):
        result = await lookup_cached_response(
            user_id="user-a",
            message="hello",
            has_attachment=False,
            is_voice=False,
            app_version="1",
        )
    assert result is None


@pytest.mark.asyncio
async def test_store_only_writes_eligible_responses():
    with mock.patch(
        "intelligence.semantic_cache.cache_set",
        new=mock.AsyncMock(return_value=True),
    ) as cache_set:
        stored = await store_cached_response(
            user_id="user-a",
            message="what is the refund policy",
            response="Refunds are available within 30 days.",
            has_attachment=False,
            is_voice=False,
            ttl_seconds=300,
            app_version="1",
        )
    assert stored is True
    cache_set.assert_awaited_once()

    with mock.patch(
        "intelligence.semantic_cache.cache_set",
        new=mock.AsyncMock(return_value=True),
    ) as cache_set:
        stored = await store_cached_response(
            user_id="user-a",
            message="what is in this file",
            response="answer",
            has_attachment=True,
            is_voice=False,
            ttl_seconds=300,
        )
    assert stored is False
    cache_set.assert_not_awaited()


@pytest.mark.asyncio
async def test_store_rejects_missing_user_and_nonpositive_ttl():
    assert (
        await store_cached_response(
            user_id=None,
            message="hello",
            response="answer",
            has_attachment=False,
            is_voice=False,
            ttl_seconds=300,
        )
        is False
    )
    assert (
        await store_cached_response(
            user_id="user-a",
            message="hello",
            response="answer",
            has_attachment=False,
            is_voice=False,
            ttl_seconds=0,
        )
        is False
    )
