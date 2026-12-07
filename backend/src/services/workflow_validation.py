"""
src/services/workflow_validation.py — Strict DAG Validation for Workflow Studio
=============================================================================
Validates user-authored and compiled workflow graphs before they are saved or
executed. Returns structured issues so both the API and Studio can show
actionable errors instead of silently mutating or executing bad graphs.
"""
import re
from collections import deque
from typing import Any
from zoneinfo import ZoneInfo

from apscheduler.triggers.cron import CronTrigger

from services.composio_service import CURATED_ACTIONS_BY_SLUG
from services.workflow_compiler import CATALOG_BY_TYPE

MAX_NODES = 200
MAX_EDGES = 400

_SOURCE_HANDLE_RE = re.compile(r"^(default|out|top_out|true|false|case_\d+)$")
_TARGET_HANDLE_RE = re.compile(r"^(default|in|model|memory|tools|in_\d+)$")

_SUB_PORT_HANDLES = {"model", "memory", "tools"}
_TRIGGER_TYPES = {
    node_type
    for node_type, meta in CATALOG_BY_TYPE.items()
    if meta.get("category") == "trigger"
}


def _issue(
    code: str,
    message: str,
    *,
    node_id: str | None = None,
    edge_id: str | None = None,
) -> dict[str, Any]:
    payload: dict[str, Any] = {"code": code, "message": message}
    if node_id is not None:
        payload["node_id"] = node_id
    if edge_id is not None:
        payload["edge_id"] = edge_id
    return payload


def _is_valid_timezone(value: Any) -> bool:
    if not value:
        return True
    try:
        ZoneInfo(str(value))
    except Exception:
        return False
    return True


def _validate_cron_node(
    node_id: str,
    node_type: str,
    config: dict[str, Any],
    issues: list[dict[str, Any]],
) -> None:
    if node_type != "cron_schedule":
        return
    cron_expr = str(config.get("cron_expression") or "").strip()
    if not cron_expr:
        issues.append(
            _issue(
                "missing_config",
                "Schedule node requires a cron_expression.",
                node_id=node_id,
            )
        )
        return
    timezone = config.get("timezone") or "UTC"
    if not _is_valid_timezone(timezone):
        issues.append(
            _issue(
                "invalid_timezone",
                f"Schedule node has unknown timezone '{timezone}'.",
                node_id=node_id,
            )
        )
        return
    try:
        CronTrigger.from_crontab(cron_expr, timezone=str(timezone))
    except Exception as exc:
        issues.append(
            _issue(
                "invalid_cron",
                f"Invalid cron expression '{cron_expr}': {exc}",
                node_id=node_id,
            )
        )


def _detect_cycles(
    node_ids: set[str],
    edges: list[dict[str, Any]],
    issues: list[dict[str, Any]],
) -> None:
    adj: dict[str, list[str]] = {node_id: [] for node_id in node_ids}
    indeg: dict[str, int] = dict.fromkeys(node_ids, 0)

    for edge in edges:
        source = str(edge.get("source") or "")
        target = str(edge.get("target") or "")
        if source in node_ids and target in node_ids and source != target:
            adj[source].append(target)
            indeg[target] += 1

    queue = deque(node_id for node_id, degree in indeg.items() if degree == 0)
    visited: set[str] = set()
    while queue:
        current = queue.popleft()
        if current in visited:
            continue
        visited.add(current)
        for nxt in adj[current]:
            indeg[nxt] -= 1
            if indeg[nxt] <= 0:
                queue.append(nxt)

    cyclic = sorted(node_ids - visited)
    if cyclic:
        issues.append(
            _issue(
                "cycle_detected",
                "Workflow graph contains a cycle involving nodes: "
                + ", ".join(cyclic[:10])
                + ("..." if len(cyclic) > 10 else ""),
                node_id=cyclic[0],
            )
        )


def validate_workflow_graph(
    nodes: list[dict[str, Any]] | None,
    edges: list[dict[str, Any]] | None,
    *,
    require_trigger: bool = True,
    timezone: str | None = None,
) -> list[dict[str, Any]]:
    """Return a list of validation issues; an empty list means the graph is valid."""
    issues: list[dict[str, Any]] = []
    node_rows = nodes or []
    edge_rows = edges or []

    if not isinstance(node_rows, list) or not isinstance(edge_rows, list):
        return [_issue("invalid_payload", "nodes and edges must be arrays.")]

    if not node_rows:
        issues.append(_issue("empty_graph", "Workflow must contain at least one node."))
        return issues

    if len(node_rows) > MAX_NODES:
        issues.append(
            _issue(
                "too_many_nodes",
                f"Workflow has {len(node_rows)} nodes; maximum is {MAX_NODES}.",
            )
        )
    if len(edge_rows) > MAX_EDGES:
        issues.append(
            _issue(
                "too_many_edges",
                f"Workflow has {len(edge_rows)} edges; maximum is {MAX_EDGES}.",
            )
        )

    if timezone and not _is_valid_timezone(timezone):
        issues.append(
            _issue("invalid_timezone", f"Workflow timezone '{timezone}' is unknown.")
        )

    node_ids: set[str] = set()
    trigger_count = 0

    for row in node_rows:
        if not isinstance(row, dict):
            issues.append(_issue("invalid_node", "Each node must be an object."))
            continue
        node_id = str(row.get("id") or "").strip()
        node_type = str(row.get("type") or "").strip()
        if not node_id:
            issues.append(_issue("missing_node_id", "Node is missing an id."))
            continue
        if node_id in node_ids:
            issues.append(
                _issue(
                    "duplicate_node_id",
                    f"Duplicate node id '{node_id}'.",
                    node_id=node_id,
                )
            )
            continue
        node_ids.add(node_id)

        meta = CATALOG_BY_TYPE.get(node_type)
        if not meta:
            issues.append(
                _issue(
                    "unsupported_node_type",
                    f"Node '{node_id}' uses unsupported type '{node_type}'.",
                    node_id=node_id,
                )
            )
            continue
        if meta.get("available", True) is False:
            issues.append(
                _issue(
                    "unavailable_node_type",
                    f"Node type '{node_type}' is not currently available.",
                    node_id=node_id,
                )
            )
        if meta.get("category") == "trigger":
            trigger_count += 1

        config = row.get("config")
        config = config if isinstance(config, dict) else {}
        for field in meta.get("required_config", []):
            value = config.get(field)
            if value is None or (isinstance(value, str) and not value.strip()):
                issues.append(
                    _issue(
                        "missing_config",
                        f"Node '{node_id}' ({node_type}) requires '{field}'.",
                        node_id=node_id,
                    )
                )
        _validate_cron_node(node_id, node_type, config, issues)
        if node_type == "composio_action":
            slug = str(config.get("action_slug") or "").strip().upper()
            app_slug = str(config.get("app") or "").strip().lower()
            known = CURATED_ACTIONS_BY_SLUG.get(slug)
            if known and app_slug and known["app"] != app_slug:
                issues.append(
                    _issue(
                        "composio_app_mismatch",
                        f"Node '{node_id}' action '{slug}' belongs to '{known['app']}', not '{app_slug}'.",
                        node_id=node_id,
                    )
                )
            args = config.get("arguments")
            if args is not None and not isinstance(args, (dict, str)):
                issues.append(
                    _issue(
                        "invalid_composio_arguments",
                        f"Node '{node_id}' composio arguments must be an object.",
                        node_id=node_id,
                    )
                )

    if require_trigger and trigger_count == 0:
        issues.append(
            _issue(
                "missing_trigger",
                "Workflow must contain at least one trigger node.",
            )
        )

    edge_ids: set[str] = set()
    normalized_edges: list[dict[str, Any]] = []
    for row in edge_rows:
        if not isinstance(row, dict):
            issues.append(_issue("invalid_edge", "Each edge must be an object."))
            continue
        edge_id = str(row.get("id") or "").strip()
        source = str(row.get("source") or "").strip()
        target = str(row.get("target") or "").strip()
        if not edge_id:
            issues.append(_issue("missing_edge_id", "Edge is missing an id."))
        elif edge_id in edge_ids:
            issues.append(
                _issue(
                    "duplicate_edge_id",
                    f"Duplicate edge id '{edge_id}'.",
                    edge_id=edge_id,
                )
            )
        else:
            edge_ids.add(edge_id)

        if source not in node_ids:
            issues.append(
                _issue(
                    "unknown_edge_source",
                    f"Edge '{edge_id}' references unknown source '{source}'.",
                    edge_id=edge_id,
                )
            )
        if target not in node_ids:
            issues.append(
                _issue(
                    "unknown_edge_target",
                    f"Edge '{edge_id}' references unknown target '{target}'.",
                    edge_id=edge_id,
                )
            )
        if source and target and source == target:
            issues.append(
                _issue(
                    "self_edge",
                    f"Edge '{edge_id}' connects node '{source}' to itself.",
                    edge_id=edge_id,
                )
            )

        source_handle = str(row.get("source_handle") or "default")
        target_handle = str(row.get("target_handle") or "default")
        if not _SOURCE_HANDLE_RE.match(source_handle):
            issues.append(
                _issue(
                    "invalid_source_handle",
                    f"Edge '{edge_id}' has unsupported source handle '{source_handle}'.",
                    edge_id=edge_id,
                )
            )
        if not _TARGET_HANDLE_RE.match(target_handle):
            issues.append(
                _issue(
                    "invalid_target_handle",
                    f"Edge '{edge_id}' has unsupported target handle '{target_handle}'.",
                    edge_id=edge_id,
                )
            )
        normalized_edges.append({"source": source, "target": target})

    if node_ids:
        _detect_cycles(node_ids, normalized_edges, issues)

    return issues


def validation_summary(issues: list[dict[str, Any]]) -> str:
    """Human-readable one-line summary for logs and API error details."""
    if not issues:
        return "Workflow graph is valid."
    return f"{len(issues)} validation issue(s): " + "; ".join(
        str(issue.get("message") or issue.get("code")) for issue in issues[:5]
    )
