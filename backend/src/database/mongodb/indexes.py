"""MongoDB index definitions — separated from connection logic."""
from core.constants import (
    COLLECTION_API_KEYS,
    COLLECTION_AUDIT_LOGS,
    COLLECTION_COMPETITIVE_REPORTS,
    COLLECTION_COMPOSIO_CONNECTIONS,
    COLLECTION_CONTACTS,
    COLLECTION_CONVERSATIONS,
    COLLECTION_DOCUMENTS,
    COLLECTION_EMAILS,
    COLLECTION_EVENTS,
    COLLECTION_INTEGRATIONS,
    COLLECTION_MESSAGES,
    COLLECTION_NODE_EXECUTIONS,
    COLLECTION_NOTES,
    COLLECTION_OAUTH_STATES,
    COLLECTION_PROVIDERS,
    COLLECTION_REPORTS,
    COLLECTION_TASKS,
    COLLECTION_TELEMETRY,
    COLLECTION_USER_MEMORY,
    COLLECTION_USERS,
    COLLECTION_WORKFLOW_APPROVALS,
    COLLECTION_WORKFLOW_DOCUMENTS,
    COLLECTION_WORKFLOW_EXECUTIONS,
    COLLECTION_WORKFLOW_LOGS,
    COLLECTION_WORKFLOW_VERSIONS,
    COLLECTION_WORKFLOWS,
)
from core.logger import get_logger
from database.mongodb.connection import get_database

logger = get_logger(__name__)


async def create_indexes():
    """Create all necessary MongoDB indexes for optimal query performance."""
    db = get_database()
    try:
        await db[COLLECTION_USERS].create_index("email", unique=True)

        await db[COLLECTION_CONVERSATIONS].create_index([("user_id", 1), ("updated_at", -1)])
        await db[COLLECTION_MESSAGES].create_index([("conversation_id", 1), ("created_at", 1)])
        await db[COLLECTION_MESSAGES].create_index([("user_id", 1), ("conversation_id", 1)])

        await db[COLLECTION_DOCUMENTS].create_index([("user_id", 1), ("uploaded_at", -1)])
        await db[COLLECTION_DOCUMENTS].create_index([("user_id", 1), ("filename", 1)])
        await db[COLLECTION_REPORTS].create_index([("user_id", 1), ("created_at", -1)])
        await db[COLLECTION_REPORTS].create_index("conversation_id")

        await db[COLLECTION_TASKS].create_index([("user_id", 1), ("created_at", -1)])
        await db[COLLECTION_EVENTS].create_index([("user_id", 1), ("from", 1)])
        await db[COLLECTION_EMAILS].create_index([("user_id", 1), ("created_at", -1)])
        await db[COLLECTION_NOTES].create_index([("user_id", 1), ("updatedAt", -1)])

        await db[COLLECTION_PROVIDERS].create_index("user_id")
        await db[COLLECTION_API_KEYS].create_index("user_id")
        await db[COLLECTION_API_KEYS].create_index([("user_id", 1), ("providerId", 1), ("isActive", 1)])
        await db[COLLECTION_TELEMETRY].create_index([("user_id", 1), ("created_at", -1)])

        await db[COLLECTION_USER_MEMORY].create_index([("user_id", 1), ("created_at", -1)])
        await db[COLLECTION_AUDIT_LOGS].create_index([("user_id", 1), ("created_at", -1)])
        await db[COLLECTION_AUDIT_LOGS].create_index([("conversation_id", 1), ("user_id", 1)])

        await db[COLLECTION_WORKFLOWS].create_index([("user_id", 1), ("created_at", -1)])
        await db[COLLECTION_WORKFLOWS].create_index([("is_active", 1), ("trigger_type", 1)])
        await db[COLLECTION_WORKFLOWS].create_index("webhook_token", unique=True, sparse=True)
        await db[COLLECTION_WORKFLOW_LOGS].create_index([("workflow_id", 1), ("created_at", -1)])
        await db[COLLECTION_WORKFLOW_LOGS].create_index([("user_id", 1), ("created_at", -1)])

        await db[COLLECTION_WORKFLOW_VERSIONS].create_index([("workflow_id", 1), ("version", -1)])
        await db[COLLECTION_WORKFLOW_VERSIONS].create_index([("user_id", 1), ("created_at", -1)])
        await db[COLLECTION_WORKFLOW_DOCUMENTS].create_index([("workflow_id", 1), ("doc_version", -1)])
        await db[COLLECTION_WORKFLOW_DOCUMENTS].create_index([("user_id", 1), ("updated_at", -1)])
        await db[COLLECTION_WORKFLOW_EXECUTIONS].create_index([("workflow_id", 1), ("created_at", -1)])
        await db[COLLECTION_WORKFLOW_EXECUTIONS].create_index([("user_id", 1), ("status", 1), ("created_at", -1)])
        await db[COLLECTION_WORKFLOW_EXECUTIONS].create_index(
            [("workflow_id", 1), ("idempotency_key", 1)],
            unique=True,
            sparse=True,
        )
        await db[COLLECTION_NODE_EXECUTIONS].create_index([("execution_id", 1), ("started_at", 1)])
        await db[COLLECTION_NODE_EXECUTIONS].create_index([("user_id", 1), ("node_id", 1)])
        await db[COLLECTION_WORKFLOW_APPROVALS].create_index([("execution_id", 1), ("status", 1)])
        await db[COLLECTION_WORKFLOW_APPROVALS].create_index([("user_id", 1), ("status", 1), ("created_at", -1)])

        await db[COLLECTION_INTEGRATIONS].create_index("user_id")
        await db[COLLECTION_COMPOSIO_CONNECTIONS].create_index([("user_id", 1), ("app_slug", 1)])
        await db[COLLECTION_COMPOSIO_CONNECTIONS].create_index([("user_id", 1), ("connected_account_id", 1)])
        await db[COLLECTION_CONTACTS].create_index("created_at")
        await db[COLLECTION_COMPETITIVE_REPORTS].create_index([("user_id", 1), ("created_at", -1)])
        await db[COLLECTION_OAUTH_STATES].create_index("nonce", unique=True)
        await db[COLLECTION_OAUTH_STATES].create_index("expires_at", expireAfterSeconds=0)

        logger.info("All MongoDB collection indexes verified")
    except Exception as e:
        logger.warning(f"Index creation warning (non-fatal): {e}")
