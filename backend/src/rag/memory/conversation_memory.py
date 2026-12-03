"""MongoDB-backed conversation memory for persistent chat context."""
from datetime import UTC, datetime

from core.logger import get_logger

logger = get_logger(__name__)


async def get_conversation_history(
    messages_collection,
    conversation_id: str,
    limit: int = 10,
    user_id: str | None = None,
) -> list[dict]:
    """
    Fetch the last N messages for a conversation from MongoDB.
    Returns list of {role, content} dicts.
    """
    try:
        query: dict = {"conversation_id": conversation_id}
        if user_id:
            query["user_id"] = user_id
        docs = await messages_collection.find(
            query
        ).sort("created_at", -1).limit(limit).to_list(limit)
        docs = list(reversed(docs))
        return [{"role": d["role"], "content": d["content"]} for d in docs]
    except Exception as e:
        logger.warning(f"Could not load conversation history: {e}")
        return []


async def save_message(
    messages_collection,
    conversation_id: str,
    user_id: str,
    role: str,
    content: str,
    sources: list[dict] | None = None,
) -> None:
    """Persist a single message to MongoDB."""
    await messages_collection.insert_one({
        "conversation_id": conversation_id,
        "user_id": user_id,
        "role": role,
        "content": content,
        "sources": sources or [],
        "created_at": datetime.now(UTC),
    })
