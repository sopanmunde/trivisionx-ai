"""
src/services/composio_service.py — Composio v3 Connected Accounts, Catalog & Tool Runner
=========================================================================================
Provides multi-tenant OAuth connection management, user-scoped action catalog discovery,
strict action validation, destructive action guards, and auditable tool execution via
Composio v3 REST API (`https://backend.composio.dev/api/v3`).
"""
import json
import re
import time
from typing import Any

import httpx

from core.config import settings
from core.logger import get_logger
from database.mongodb.repositories.audit_log_repository import insert_audit_log
from database.mongodb.repositories.composio_repository import (
    delete_composio_connection,
    get_active_connection_for_app,
    get_composio_connection_by_id,
    list_composio_connections,
    upsert_composio_connection,
)

logger = get_logger(__name__)

_TOOL_SLUG_RE = re.compile(r"^[A-Z0-9][A-Z0-9_]{1,120}$")
_APP_SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,60}$")

# Curated catalog of primary TriVisionX toolkits & actions (read + write + destructive).
# Dynamic schemas from Composio `/tools` merge on top when `COMPOSIO_API_KEY` is configured.
CURATED_COMPOSIO_APPS: list[dict[str, Any]] = [
    {
        "slug": "gmail",
        "name": "Gmail",
        "category": "Communication",
        "description": "Read unread emails, summarize threads, create drafts, and send email replies via OAuth.",
        "actions": [
            {
                "slug": "GMAIL_FETCH_EMAILS",
                "name": "Fetch Emails",
                "description": "Retrieve emails matching a Gmail search query such as 'is:unread'.",
                "risk_level": "read",
                "requires_approval": False,
                "default_arguments": {"query": "is:unread", "max_results": 10},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "query": {"type": "string", "description": "Gmail search query (e.g. is:unread)", "default": "is:unread"},
                        "max_results": {"type": "integer", "description": "Max emails to return", "default": 10},
                    },
                    "required": ["query"],
                },
            },
            {
                "slug": "GMAIL_LIST_THREADS",
                "name": "List Email Threads",
                "description": "List recent email conversation threads from the user's mailbox.",
                "risk_level": "read",
                "requires_approval": False,
                "default_arguments": {"query": "in:inbox", "max_results": 10},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "query": {"type": "string", "default": "in:inbox"},
                        "max_results": {"type": "integer", "default": 10},
                    },
                    "required": [],
                },
            },
            {
                "slug": "GMAIL_CREATE_EMAIL_DRAFT",
                "name": "Create Email Draft",
                "description": "Save a draft email without sending externally.",
                "risk_level": "write",
                "requires_approval": False,
                "default_arguments": {"recipient_email": "", "subject": "{{ $json.title }}", "body": "{{ $json.summary }}"},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "recipient_email": {"type": "string"},
                        "subject": {"type": "string"},
                        "body": {"type": "string"},
                    },
                    "required": ["recipient_email", "subject", "body"],
                },
            },
            {
                "slug": "GMAIL_SEND_EMAIL",
                "name": "Send Email",
                "description": "Send an external email through the user's connected Gmail account.",
                "risk_level": "destructive",
                "requires_approval": True,
                "default_arguments": {"recipient_email": "", "subject": "{{ $json.title }}", "body": "{{ $json.summary }}"},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "recipient_email": {"type": "string", "description": "Recipient email address"},
                        "subject": {"type": "string", "description": "Email subject line"},
                        "body": {"type": "string", "description": "Email body text or HTML"},
                    },
                    "required": ["recipient_email", "subject", "body"],
                },
            },
        ],
    },
    {
        "slug": "slack",
        "name": "Slack",
        "category": "Messaging",
        "description": "Post formatted digests, list workspace channels, and inspect Slack threads.",
        "actions": [
            {
                "slug": "SLACK_LIST_ALL_CHANNELS",
                "name": "List Channels",
                "description": "List Slack channels the connected user can access.",
                "risk_level": "read",
                "requires_approval": False,
                "default_arguments": {"types": "public_channel,private_channel", "limit": 50},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "types": {"type": "string", "default": "public_channel,private_channel"},
                        "limit": {"type": "integer", "default": 50},
                    },
                    "required": [],
                },
            },
            {
                "slug": "SLACK_FETCH_CONVERSATION_HISTORY",
                "name": "Read Channel History",
                "description": "Fetch recent messages from a Slack channel.",
                "risk_level": "read",
                "requires_approval": False,
                "default_arguments": {"channel": "#general", "limit": 20},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "channel": {"type": "string"},
                        "limit": {"type": "integer", "default": 20},
                    },
                    "required": ["channel"],
                },
            },
            {
                "slug": "SLACK_SEND_MESSAGE",
                "name": "Send Channel Message",
                "description": "Post a message or automation summary to a Slack channel.",
                "risk_level": "write",
                "requires_approval": True,
                "default_arguments": {"channel": "#general", "text": "{{ $json.summary }}"},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "channel": {"type": "string", "description": "Slack channel name or ID (e.g. #general)"},
                        "text": {"type": "string", "description": "Message text or markdown summary"},
                    },
                    "required": ["channel", "text"],
                },
            },
        ],
    },
    {
        "slug": "notion",
        "name": "Notion",
        "category": "Knowledge",
        "description": "Search workspace pages, create new Notion briefs, and append summary blocks.",
        "actions": [
            {
                "slug": "NOTION_SEARCH_NOTION_PAGE",
                "name": "Search Pages",
                "description": "Search Notion pages and databases by title or keyword.",
                "risk_level": "read",
                "requires_approval": False,
                "default_arguments": {"query": ""},
                "input_schema": {
                    "type": "object",
                    "properties": {"query": {"type": "string"}},
                    "required": [],
                },
            },
            {
                "slug": "NOTION_CREATE_NOTION_PAGE",
                "name": "Create Notion Page",
                "description": "Create a new Notion page under a parent page or database.",
                "risk_level": "write",
                "requires_approval": True,
                "default_arguments": {"parent_id": "", "title": "{{ $json.title }}", "content": "{{ $json.summary }}"},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "parent_id": {"type": "string"},
                        "title": {"type": "string"},
                        "content": {"type": "string"},
                    },
                    "required": ["title", "content"],
                },
            },
        ],
    },
    {
        "slug": "github",
        "name": "GitHub",
        "category": "Engineering",
        "description": "Read PRs/issues and open follow-up tickets on connected repositories.",
        "actions": [
            {
                "slug": "GITHUB_LIST_REPOSITORY_ISSUES",
                "name": "List Repo Issues",
                "description": "List open issues or pull requests in a GitHub repository.",
                "risk_level": "read",
                "requires_approval": False,
                "default_arguments": {"owner": "", "repo": "", "state": "open"},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "owner": {"type": "string"},
                        "repo": {"type": "string"},
                        "state": {"type": "string", "default": "open"},
                    },
                    "required": ["owner", "repo"],
                },
            },
            {
                "slug": "GITHUB_CREATE_AN_ISSUE",
                "name": "Create GitHub Issue",
                "description": "Create an issue in a repository.",
                "risk_level": "write",
                "requires_approval": True,
                "default_arguments": {"owner": "", "repo": "", "title": "{{ $json.title }}", "body": "{{ $json.summary }}"},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "owner": {"type": "string"},
                        "repo": {"type": "string"},
                        "title": {"type": "string"},
                        "body": {"type": "string"},
                    },
                    "required": ["owner", "repo", "title"],
                },
            },
        ],
    },
    {
        "slug": "jira",
        "name": "Jira",
        "category": "Project Management",
        "description": "Search Jira issues with JQL and open tickets for escalations.",
        "actions": [
            {
                "slug": "JIRA_SEARCH_FOR_ISSUES_USING_JQL_GET",
                "name": "Search Jira Issues",
                "description": "Search Jira issues using a JQL filter string.",
                "risk_level": "read",
                "requires_approval": False,
                "default_arguments": {"jql": "ORDER BY updated DESC", "maxResults": 10},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "jql": {"type": "string"},
                        "maxResults": {"type": "integer", "default": 10},
                    },
                    "required": ["jql"],
                },
            },
            {
                "slug": "JIRA_CREATE_ISSUE",
                "name": "Create Jira Issue",
                "description": "Open a new ticket in Jira.",
                "risk_level": "write",
                "requires_approval": True,
                "default_arguments": {"project_key": "AI", "summary": "{{ $json.title }}", "description": "{{ $json.summary }}"},
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "project_key": {"type": "string"},
                        "summary": {"type": "string"},
                        "description": {"type": "string"},
                    },
                    "required": ["project_key", "summary"],
                },
            },
        ],
    },
]

CURATED_ACTIONS_BY_SLUG: dict[str, dict[str, Any]] = {
    action["slug"]: {**action, "app": app["slug"], "app_name": app["name"]}
    for app in CURATED_COMPOSIO_APPS
    for action in app["actions"]
}

_REMOTE_TOOLS_CACHE: dict[str, tuple[float, list[dict[str, Any]]]] = {}
_CACHE_TTL_SECONDS = 120.0

_DESTRUCTIVE_VERBS = (
    "SEND",
    "DELETE",
    "REMOVE",
    "TRASH",
    "ARCHIVE",
    "CREATE",
    "UPDATE",
    "POST",
    "PUBLISH",
    "APPEND",
)


def composio_entity_id(user_id: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9_-]", "", str(user_id or "anonymous"))[:64]
    return f"trivisionx_{clean or 'anonymous'}"


def is_composio_configured() -> bool:
    return bool((settings.COMPOSIO_API_KEY or "").strip())


def is_destructive_composio_action(action_slug: str) -> bool:
    slug = (action_slug or "").strip().upper()
    meta = CURATED_ACTIONS_BY_SLUG.get(slug)
    if meta:
        return bool(meta.get("requires_approval"))
    return any(verb in slug for verb in _DESTRUCTIVE_VERBS)


def _composio_headers() -> dict[str, str]:
    api_key = (settings.COMPOSIO_API_KEY or "").strip()
    if not api_key:
        raise RuntimeError(
            "COMPOSIO_API_KEY is not configured in backend environment variables."
        )
    return {
        "x-api-key": api_key,
        "Content-Type": "application/json",
    }


def _composio_base_url() -> str:
    base = (settings.COMPOSIO_BASE_URL or "https://backend.composio.dev/api/v3").strip().rstrip("/")
    if not base.startswith("https://"):
        raise ValueError("COMPOSIO_BASE_URL must use https://")
    return base


def _parse_auth_config_map() -> dict[str, str]:
    raw = (settings.COMPOSIO_AUTH_CONFIG_IDS or "").strip()
    if not raw:
        return {}
    if raw.startswith("{"):
        try:
            parsed = json.loads(raw)
            if isinstance(parsed, dict):
                return {str(k).lower().strip(): str(v).strip() for k, v in parsed.items() if v}
        except Exception:
            return {}
    out: dict[str, str] = {}
    for pair in raw.split(","):
        if "=" in pair:
            k, v = pair.split("=", 1)
            if k.strip() and v.strip():
                out[k.strip().lower()] = v.strip()
    return out


async def _resolve_auth_config_id(
    client: httpx.AsyncClient, app_slug: str, explicit_auth_config_id: str | None = None
) -> str:
    if explicit_auth_config_id and explicit_auth_config_id.strip():
        return explicit_auth_config_id.strip()
    mapped = _parse_auth_config_map().get(app_slug.lower().strip())
    if mapped:
        return mapped

    res = await client.get(
        f"{_composio_base_url()}/auth_configs",
        headers=_composio_headers(),
        params={"toolkit_slug": app_slug.lower().strip()},
    )
    if res.is_success:
        data = res.json()
        items = data.get("items") if isinstance(data, dict) else (data if isinstance(data, list) else [])
        for item in items or []:
            if isinstance(item, dict) and item.get("id"):
                return str(item["id"])
    raise RuntimeError(
        f"No Composio Auth Config found for '{app_slug}'. Create one in Composio Dashboard or pass auth_config_id."
    )


async def initiate_app_connection(
    *,
    user_id: str,
    app_slug: str,
    redirect_url: str | None = None,
    auth_config_id: str | None = None,
) -> dict[str, Any]:
    """Starts a Composio hosted OAuth flow scoped strictly to this user's entity_id."""
    slug = app_slug.lower().strip()
    if not _APP_SLUG_RE.match(slug):
        raise ValueError(f"Invalid Composio app slug '{app_slug}'.")
    if not is_composio_configured():
        raise RuntimeError(
            "COMPOSIO_API_KEY is not set. Add COMPOSIO_API_KEY to backend/.env to connect apps via Composio OAuth."
        )

    entity_id = composio_entity_id(user_id)
    callback = (
        (redirect_url or "").strip()
        or (settings.COMPOSIO_REDIRECT_URI or "").strip()
        or f"{settings.FRONTEND_URL.rstrip('/')}/dashboard/workflows?composio_callback=1"
    )

    async with httpx.AsyncClient(timeout=15.0) as client:
        resolved_ac = await _resolve_auth_config_id(client, slug, auth_config_id)
        payload = {
            "auth_config_id": resolved_ac,
            "user_id": entity_id,
            "callback_url": callback,
        }
        res = await client.post(
            f"{_composio_base_url()}/connected_accounts/link",
            headers=_composio_headers(),
            json=payload,
        )
        if res.status_code == 404:
            res = await client.post(
                f"{_composio_base_url()}/connected_accounts/auth_links",
                headers=_composio_headers(),
                json=payload,
            )
        if not res.is_success:
            raise RuntimeError(f"Composio auth link creation failed ({res.status_code}): {res.text[:240]}")
        data = res.json() if res.content else {}

    ca_id = str(data.get("connected_account_id") or data.get("id") or "")
    redirect_link = str(data.get("redirect_url") or data.get("redirectUrl") or "")
    saved = await upsert_composio_connection(
        user_id=user_id,
        entity_id=entity_id,
        app_slug=slug,
        connected_account_id=ca_id,
        status="INITIATED",
        auth_config_id=resolved_ac,
        app_name=slug.title(),
        redirect_url=redirect_link,
    )
    return {
        "connection": saved,
        "connected_account_id": ca_id,
        "app_slug": slug,
        "entity_id": entity_id,
        "redirect_url": redirect_link,
        "status": "INITIATED",
    }


async def sync_user_connections(user_id: str) -> list[dict[str, Any]]:
    """Syncs user's Composio connected accounts from Composio v3 into MongoDB when API key is present."""
    if not is_composio_configured():
        return await list_composio_connections(user_id)

    entity_id = composio_entity_id(user_id)
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            res = await client.get(
                f"{_composio_base_url()}/connected_accounts",
                headers=_composio_headers(),
                params={"user_ids": entity_id},
            )
            if res.is_success:
                data = res.json()
                items = data.get("items") if isinstance(data, dict) else (data if isinstance(data, list) else [])
                for item in items or []:
                    if not isinstance(item, dict):
                        continue
                    toolkit_obj = item.get("toolkit") if isinstance(item.get("toolkit"), dict) else {}
                    slug = str(toolkit_obj.get("slug") or item.get("appName") or item.get("toolkit_slug") or "").lower().strip()
                    ca_id = str(item.get("id") or item.get("nanoid") or "")
                    status = str(item.get("status") or "ACTIVE").upper()
                    if slug and ca_id:
                        await upsert_composio_connection(
                            user_id=user_id,
                            entity_id=entity_id,
                            app_slug=slug,
                            connected_account_id=ca_id,
                            status=status,
                            auth_config_id=str(
                                (item.get("auth_config") or {}).get("id")
                                if isinstance(item.get("auth_config"), dict)
                                else ""
                            ),
                            app_name=str(toolkit_obj.get("name") or slug.title()),
                        )
    except Exception as exc:
        logger.warning(f"[Composio] Live connection sync fallback for {entity_id}: {exc}")

    return await list_composio_connections(user_id)


async def revoke_user_connection(user_id: str, connection_id: str) -> bool:
    """Disconnects a Composio connected account strictly owned by the caller."""
    existing = await get_composio_connection_by_id(connection_id, user_id)
    if not existing:
        return False

    ca_id = str(existing.get("connected_account_id") or "")
    if is_composio_configured() and ca_id:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                await client.delete(
                    f"{_composio_base_url()}/connected_accounts/{ca_id}",
                    headers=_composio_headers(),
                )
        except Exception as exc:
            logger.warning(f"[Composio] Remote disconnect warning for {ca_id}: {exc}")

    deleted = await delete_composio_connection(connection_id, user_id)
    if deleted:
        await insert_audit_log({
            "user_id": user_id,
            "mode": "composio_connection_revoked",
            "query": f"Disconnect Composio app: {existing.get('app_slug')}",
            "provider": "composio",
            "app_slug": existing.get("app_slug"),
            "connected_account_id": ca_id,
        })
    return deleted


async def _fetch_remote_tools_for_app(app_slug: str) -> list[dict[str, Any]]:
    if not is_composio_configured():
        return []
    now = time.time()
    cached = _REMOTE_TOOLS_CACHE.get(app_slug)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return cached[1]
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(
                f"{_composio_base_url()}/tools",
                headers=_composio_headers(),
                params={"toolkit_slug": app_slug, "limit": 25},
            )
            if not res.is_success:
                return []
            data = res.json()
            items = data.get("items") if isinstance(data, dict) else (data if isinstance(data, list) else [])
            normalized: list[dict[str, Any]] = []
            for item in items or []:
                if not isinstance(item, dict):
                    continue
                slug = str(item.get("slug") or item.get("name") or "").upper().strip()
                if not _TOOL_SLUG_RE.match(slug):
                    continue
                schema = item.get("input_parameters") or item.get("parameters") or {"type": "object", "properties": {}}
                normalized.append({
                    "slug": slug,
                    "name": str(item.get("name") or slug.replace("_", " ").title()),
                    "description": str(item.get("description") or "")[:240],
                    "risk_level": "destructive" if is_destructive_composio_action(slug) else "read",
                    "requires_approval": is_destructive_composio_action(slug),
                    "default_arguments": {},
                    "input_schema": schema,
                })
            _REMOTE_TOOLS_CACHE[app_slug] = (now, normalized)
            return normalized
    except Exception as exc:
        logger.debug(f"[Composio] Remote catalog fetch skipped for {app_slug}: {exc}")
        return []


async def get_user_action_catalog(
    user_id: str,
    *,
    app_slugs: list[str] | None = None,
    connected_only: bool = False,
) -> dict[str, Any]:
    """Returns apps and actions available for the user, annotated with active connection status."""
    connections = await sync_user_connections(user_id)
    active_by_app: dict[str, dict[str, Any]] = {}
    for c in connections:
        slug = str(c.get("app_slug") or "").lower()
        if not slug:
            continue
        if c.get("status", "").upper() == "ACTIVE" or slug not in active_by_app:
            active_by_app[slug] = c

    requested_apps = {s.lower().strip() for s in (app_slugs or []) if s and _APP_SLUG_RE.match(s.lower().strip())}
    apps_out: list[dict[str, Any]] = []
    actions_flat: list[dict[str, Any]] = []

    seen_apps: set[str] = set()
    app_definitions = list(CURATED_COMPOSIO_APPS)

    # Include any extra user-connected Composio apps beyond the curated starter set (500+ apps support)
    for c_slug, c_doc in active_by_app.items():
        if not any(a["slug"] == c_slug for a in app_definitions):
            app_definitions.append({
                "slug": c_slug,
                "name": str(c_doc.get("app_name") or c_slug.title()),
                "category": "Connected App",
                "description": f"Live Composio connector for {c_slug.title()}",
                "actions": [],
            })

    for app in app_definitions:
        slug = app["slug"]
        if requested_apps and slug not in requested_apps:
            continue
        if slug in seen_apps:
            continue
        seen_apps.add(slug)

        conn = active_by_app.get(slug)
        is_connected = bool(conn and str(conn.get("status") or "").upper() == "ACTIVE")
        if connected_only and not is_connected:
            continue

        merged_actions: dict[str, dict[str, Any]] = {
            a["slug"]: {
                **a,
                "app": slug,
                "app_name": app["name"],
                "connected": is_connected,
                "connected_account_id": conn.get("connected_account_id") if conn and is_connected else None,
            }
            for a in app["actions"]
        }

        if is_composio_configured() and (is_connected or slug in requested_apps):
            remote_tools = await _fetch_remote_tools_for_app(slug)
            for rt in remote_tools:
                if rt["slug"] not in merged_actions:
                    merged_actions[rt["slug"]] = {
                        **rt,
                        "app": slug,
                        "app_name": app["name"],
                        "connected": is_connected,
                        "connected_account_id": conn.get("connected_account_id") if conn and is_connected else None,
                    }

        action_list = list(merged_actions.values())
        apps_out.append({
            "slug": slug,
            "name": app["name"],
            "category": app["category"],
            "description": app["description"],
            "connected": is_connected,
            "connection_status": conn.get("status") if conn else "DISCONNECTED",
            "connected_account_id": conn.get("connected_account_id") if conn else None,
            "actions": action_list,
        })
        actions_flat.extend(action_list)

    return {
        "composio_configured": is_composio_configured(),
        "entity_id": composio_entity_id(user_id),
        "connected_count": sum(1 for a in apps_out if a["connected"]),
        "apps": apps_out,
        "actions": actions_flat,
    }


async def export_catalog_as_mcp_tools(user_id: str) -> list[dict[str, Any]]:
    """Exports the user's Composio catalog in MCP-compatible tool descriptor format."""
    catalog = await get_user_action_catalog(user_id)
    return [
        {
            "name": act["slug"],
            "description": act["description"],
            "inputSchema": act.get("input_schema") or {"type": "object", "properties": {}},
            "annotations": {
                "app": act["app"],
                "connected": bool(act.get("connected")),
                "requiresApproval": bool(act.get("requires_approval")),
                "riskLevel": act.get("risk_level", "read"),
            },
        }
        for act in catalog["actions"]
    ]


async def execute_composio_action(
    *,
    user_id: str,
    app_slug: str,
    action_slug: str,
    arguments: dict[str, Any] | None = None,
    connected_account_id: str | None = None,
    dry_run: bool = False,
) -> dict[str, Any]:
    """
    Executes a single validated Composio action strictly under the authenticated user's
    connected account, supporting dry-run preview and immutable Mongo audit logging.
    """
    app_clean = (app_slug or "").lower().strip()
    action_clean = (action_slug or "").upper().strip()
    args = dict(arguments or {})

    if not _APP_SLUG_RE.match(app_clean):
        raise ValueError(f"Invalid app slug '{app_slug}'.")
    if not _TOOL_SLUG_RE.match(action_clean):
        raise ValueError(f"Invalid Composio action slug '{action_slug}'.")

    catalog = await get_user_action_catalog(user_id)
    allowed_map = {a["slug"]: a for a in catalog["actions"]}
    action_meta = allowed_map.get(action_clean)
    if not action_meta:
        raise ValueError(f"Action '{action_clean}' is not in the allowed Composio catalog.")
    if action_meta["app"] != app_clean:
        raise ValueError(
            f"Action '{action_clean}' belongs to app '{action_meta['app']}', not '{app_clean}'."
        )

    if dry_run:
        return {
            "dispatched": False,
            "dry_run": True,
            "simulated": True,
            "app": app_clean,
            "action": action_clean,
            "requires_approval": bool(action_meta.get("requires_approval")),
            "would_send": {
                "app": app_clean,
                "action_slug": action_clean,
                "arguments": args,
            },
            "summary": f"[Dry Run] Simulated Composio {app_clean}:{action_clean}.",
        }

    if not is_composio_configured():
        raise RuntimeError(
            "COMPOSIO_API_KEY is not configured. Add COMPOSIO_API_KEY in backend/.env to run live Composio actions."
        )

    # Strictly enforce connected account ownership for this user
    if connected_account_id:
        conn = await get_composio_connection_by_id(connected_account_id, user_id)
        if not conn:
            raise PermissionError("Requested Composio connected_account_id does not belong to current user.")
        if conn.get("app_slug") != app_clean:
            raise PermissionError("Connected account app mismatch.")
        if str(conn.get("status") or "").upper() != "ACTIVE":
            raise PermissionError(f"Connected account for '{app_clean}' is not active.")
        ca_id = str(conn.get("connected_account_id") or "")
    else:
        active_conn = await get_active_connection_for_app(user_id, app_clean)
        if not active_conn:
            raise PermissionError(
                f"App '{app_clean}' is not connected for your account. Connect '{app_clean}' via Composio OAuth first."
            )
        ca_id = str(active_conn.get("connected_account_id") or "")

    entity_id = composio_entity_id(user_id)
    payload = {
        "user_id": entity_id,
        "connected_account_id": ca_id,
        "arguments": args,
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        res = await client.post(
            f"{_composio_base_url()}/tools/execute/{action_clean}",
            headers=_composio_headers(),
            json=payload,
        )
        if not res.is_success:
            await insert_audit_log({
                "user_id": user_id,
                "mode": "composio_action",
                "query": f"{app_clean}:{action_clean}",
                "provider": "composio",
                "status": "failed",
                "error": res.text[:240],
            })
            raise RuntimeError(f"Composio execute failed ({res.status_code}): {res.text[:240]}")
        result_body = res.json() if res.content else {}

    data_out = result_body.get("data", result_body)
    successful = bool(result_body.get("successful", True))
    if not successful:
        err_msg = str(result_body.get("error") or "Composio tool returned unsuccessful status")
        await insert_audit_log({
            "user_id": user_id,
            "mode": "composio_action",
            "query": f"{app_clean}:{action_clean}",
            "provider": "composio",
            "status": "failed",
            "error": err_msg[:240],
        })
        raise RuntimeError(err_msg)

    await insert_audit_log({
        "user_id": user_id,
        "mode": "composio_action",
        "query": f"{app_clean}:{action_clean}",
        "provider": "composio",
        "status": "success",
        "connected_account_id": ca_id,
    })

    summary = f"Executed {action_clean} via Composio ({app_clean})."
    if isinstance(data_out, dict):
        if isinstance(data_out.get("messages"), list):
            summary = f"Fetched {len(data_out['messages'])} item(s) via {action_clean}."
        elif isinstance(data_out.get("summary"), str) and data_out["summary"]:
            summary = data_out["summary"][:300]

    return {
        "dispatched": True,
        "dry_run": False,
        "app": app_clean,
        "action": action_clean,
        "connected_account_id": ca_id,
        "data": data_out,
        "summary": summary,
    }
