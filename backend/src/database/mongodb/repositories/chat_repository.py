"""Chat repository — messages and conversation persistence."""
from datetime import UTC, datetime

from bson import ObjectId
from bson.errors import InvalidId

from core.constants import COLLECTION_CONVERSATIONS, COLLECTION_MESSAGES
from core.logger import get_logger
from database.mongodb.connection import get_database

logger = get_logger(__name__)


def _db():
    return get_database()


async def insert_message(
    conversation_id: str,
    user_id: str,
    role: str,
    content: str,
    sources: list[dict] | None = None,
    attached_file: dict | None = None,
    agent_steps: list[dict] | None = None,
    source_heatmap: list[dict] | None = None,
) -> str:
    doc = {
        "conversation_id": conversation_id,
        "user_id": user_id,
        "role": role,
        "content": content,
        "sources": sources or [],
        "agent_steps": agent_steps or [],
        "source_heatmap": source_heatmap or [],
        "created_at": datetime.now(UTC),
    }
    if attached_file:
        doc["attachedFile"] = attached_file
    result = await _db()[COLLECTION_MESSAGES].insert_one(doc)
    return str(result.inserted_id)


async def get_messages(conversation_id: str, user_id: str, limit: int = 100) -> list[dict]:
    docs = await _db()[COLLECTION_MESSAGES].find(
        {"conversation_id": conversation_id, "user_id": user_id}
    ).sort("created_at", 1).limit(limit).to_list(limit)
    for d in docs:
        d["id"] = str(d.pop("_id"))
        created_at = d.get("created_at")
        if hasattr(created_at, "isoformat"):
            d["created_at"] = created_at.isoformat()
    return docs


async def get_history(conversation_id: str, user_id: str, limit: int = 10) -> list[dict]:
    """Returns last N messages as {role, content} for LLM context."""
    docs = await _db()[COLLECTION_MESSAGES].find(
        {"conversation_id": conversation_id, "user_id": user_id}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    return [{"role": d["role"], "content": d["content"]} for d in reversed(docs)]


async def touch_conversation(conversation_id: str, user_id: str) -> None:
    """Update the updated_at timestamp on a conversation."""
    try:
        await _db()[COLLECTION_CONVERSATIONS].update_one(
            {"_id": ObjectId(conversation_id), "user_id": user_id},
            {"$set": {"updated_at": datetime.now(UTC)}},
        )
    except InvalidId:
        pass
