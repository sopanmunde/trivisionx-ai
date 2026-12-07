"""Composio connected-account metadata repository scoped strictly per user."""
from datetime import UTC, datetime
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId

from core.constants import COLLECTION_COMPOSIO_CONNECTIONS
from core.logger import get_logger
from database.mongodb.connection import get_database

logger = get_logger(__name__)


def _db():
    return get_database()


def _serialize(doc: dict[str, Any] | None) -> dict[str, Any] | None:
    if not doc:
        return None
    out = dict(doc)
    if "_id" in out:
        out["id"] = str(out.pop("_id"))
    for key in ("created_at", "updated_at", "last_synced_at"):
        val = out.get(key)
        if isinstance(val, datetime):
            out[key] = val.isoformat()
    # Defense in depth: never persist or leak raw tokens if ever injected
    for secret_key in ("access_token", "refresh_token", "token", "api_key"):
        out.pop(secret_key, None)
    return out


async def list_composio_connections(user_id: str) -> list[dict[str, Any]]:
    cursor = (
        _db()[COLLECTION_COMPOSIO_CONNECTIONS]
        .find({"user_id": user_id})
        .sort("updated_at", -1)
        .limit(100)
    )
    docs = await cursor.to_list(length=100)
    return [d for d in (_serialize(x) for x in docs) if d is not None]


async def get_composio_connection_by_id(
    connection_id: str, user_id: str
) -> dict[str, Any] | None:
    col = _db()[COLLECTION_COMPOSIO_CONNECTIONS]
    doc = await col.find_one({"connected_account_id": connection_id, "user_id": user_id})
    if not doc:
        try:
            obj_id = ObjectId(connection_id)
            doc = await col.find_one({"_id": obj_id, "user_id": user_id})
        except (InvalidId, Exception):
            doc = None
    return _serialize(doc)


async def get_active_connection_for_app(
    user_id: str, app_slug: str
) -> dict[str, Any] | None:
    doc = await _db()[COLLECTION_COMPOSIO_CONNECTIONS].find_one(
        {
            "user_id": user_id,
            "app_slug": app_slug.lower().strip(),
            "status": {"$in": ["ACTIVE", "active"]},
        },
        sort=[("updated_at", -1)],
    )
    return _serialize(doc)


async def upsert_composio_connection(
    *,
    user_id: str,
    entity_id: str,
    app_slug: str,
    connected_account_id: str,
    status: str = "ACTIVE",
    auth_config_id: str = "",
    app_name: str = "",
    account_label: str = "",
    redirect_url: str = "",
) -> dict[str, Any] | None:
    now = datetime.now(UTC)
    slug = app_slug.lower().strip()
    ca_id = str(connected_account_id or "").strip()
    col = _db()[COLLECTION_COMPOSIO_CONNECTIONS]

    query: dict[str, Any]
    if ca_id:
        query = {"user_id": user_id, "connected_account_id": ca_id}
    else:
        query = {"user_id": user_id, "app_slug": slug, "status": {"$in": ["INITIATED", "PENDING"]}}

    payload = {
        "user_id": user_id,
        "entity_id": entity_id,
        "app_slug": slug,
        "app_name": app_name or slug.title(),
        "connected_account_id": ca_id,
        "auth_config_id": auth_config_id,
        "status": status.upper(),
        "account_label": account_label or app_name or slug.title(),
        "redirect_url": redirect_url,
        "last_synced_at": now,
        "updated_at": now,
    }
    res = await col.find_one_and_update(
        query,
        {"$set": payload, "$setOnInsert": {"created_at": now}},
        upsert=True,
        return_document=True,
    )
    return _serialize(res)


async def delete_composio_connection(connection_id: str, user_id: str) -> bool:
    col = _db()[COLLECTION_COMPOSIO_CONNECTIONS]
    res = await col.delete_one({"connected_account_id": connection_id, "user_id": user_id})
    if res.deleted_count > 0:
        return True
    try:
        obj_id = ObjectId(connection_id)
    except (InvalidId, Exception):
        return False
    res2 = await col.delete_one({"_id": obj_id, "user_id": user_id})
    return res2.deleted_count > 0
