"""Event repository — CRUD database helpers for calendar events in MongoDB."""
from datetime import UTC, datetime, timedelta

from bson.objectid import ObjectId
from pymongo import ReturnDocument

from core.constants import COLLECTION_EVENTS
from core.logger import get_logger
from database.mongodb.connection import get_database

logger = get_logger(__name__)


def _db():
    return get_database()


def clean_event(event: dict) -> dict:
    if not event:
        return event
    if "_id" in event:
        event["id"] = str(event.pop("_id"))
    return event


def get_seed_events() -> list[dict]:
    now = datetime.now(UTC)
    return [
        {
            "title": "AI Agent Architecture Sync",
            "from": (now.replace(hour=9, minute=0, second=0, microsecond=0)).isoformat(),
            "to": (now.replace(hour=10, minute=0, second=0, microsecond=0)).isoformat(),
            "type": "blue",
            "description": "Discuss Gemini integration plans and local provider endpoints.",
            "location": "Conference Room Alpha"
        },
        {
            "title": "Design Review: Dashboard Mockups",
            "from": (now.replace(hour=11, minute=30, second=0, microsecond=0)).isoformat(),
            "to": (now.replace(hour=12, minute=30, second=0, microsecond=0)).isoformat(),
            "type": "purple",
            "description": "Go over frontend layout adjustments and dark mode settings.",
            "location": "Huddle Room B"
        },
        {
            "title": "Client Demo: TriVisionX Alpha v1",
            "from": (now.replace(hour=14, minute=0, second=0, microsecond=0)).isoformat(),
            "to": (now.replace(hour=15, minute=0, second=0, microsecond=0)).isoformat(),
            "type": "green",
            "description": "Live demonstration of automated pipeline execution.",
            "location": "Virtual Meet Link"
        },
        {
            "title": "Product Launch Planning",
            "from": (now + timedelta(days=1)).replace(hour=10, minute=0, second=0, microsecond=0).isoformat(),
            "to": (now + timedelta(days=1)).replace(hour=11, minute=30, second=0, microsecond=0).isoformat(),
            "type": "orange",
            "description": "Strategic planning session for marketing and developer outreach.",
            "location": "Executive Boardroom"
        }
    ]


async def get_user_events(user_id: str) -> list[dict]:
    """Retrieves all calendar events for the user from MongoDB."""
    docs = await _db()[COLLECTION_EVENTS].find({"user_id": user_id}).sort("from", 1).to_list(1000)
    return [clean_event(d) for d in docs]


async def create_event(user_id: str, event_data: dict) -> dict:
    """Creates a new calendar event in MongoDB."""
    default_notifs = ["2d", "1d", "5h", "1h", "30m", "5m", "start"]
    payload = {
        "user_id": user_id,
        "title": event_data.get("title", "New Event"),
        "from": event_data.get("from", ""),
        "to": event_data.get("to", ""),
        "type": event_data.get("type", "blue"),
        "description": event_data.get("description", ""),
        "location": event_data.get("location", ""),
        "allDay": event_data.get("allDay", False),
        "emailNotifications": event_data.get("emailNotifications", default_notifs),
        "notificationEmail": event_data.get("notificationEmail", ""),
        "sentNotifications": [],
        "created_at": datetime.now(UTC)
    }
    await _db()[COLLECTION_EVENTS].insert_one(payload)
    return clean_event(payload)


async def update_event(user_id: str, event_id: str, event_data: dict) -> dict | None:
    """Updates an existing calendar event in MongoDB."""
    try:
        oid = ObjectId(event_id)
    except Exception:
        return None
    allowed_fields = {
        "title", "from", "to", "type", "description",
        "location", "allDay", "emailNotifications", "notificationEmail",
    }
    updates = {k: v for k, v in event_data.items() if k in allowed_fields}
    if not updates:
        doc = await _db()[COLLECTION_EVENTS].find_one({"_id": oid, "user_id": user_id})
        return clean_event(doc) if doc else None
    if "from" in updates:
        updates["sentNotifications"] = []
    updates["updated_at"] = datetime.now(UTC)
    updated = await _db()[COLLECTION_EVENTS].find_one_and_update(
        {"_id": oid, "user_id": user_id},
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    return clean_event(updated) if updated else None


async def delete_event_metadata(user_id: str, event_id: str) -> bool:
    """Deletes an event from MongoDB."""
    try:
        result = await _db()[COLLECTION_EVENTS].delete_one({
            "_id": ObjectId(event_id),
            "user_id": user_id
        })
        return result.deleted_count > 0
    except Exception as e:
        logger.error(f"Failed to delete event {event_id}: {e}")
        return False
