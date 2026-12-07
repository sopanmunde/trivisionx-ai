"""
src/services/expression_resolver.py — Safe n8n-Style Expression & Condition Evaluator
====================================================================================
Resolves `{{ $json.foo }}` and `{{ $node["NodeId"].json.bar }}` templates safely without eval().
"""
import json
import re
from datetime import UTC, datetime
from typing import Any

_EXPR_PATTERN = re.compile(r"\{\{\s*(.+?)\s*\}\}")
_NODE_ACCESS_RE = re.compile(r'^\$node\[(?:"([^"]+)"|\'([^\']+)\')\]\.json(?:\.(.*))?$')


def _lookup_path(obj: Any, path: str) -> Any:
    """Safely traverse dotted paths and array bracket notation like items[0].title."""
    if not path:
        return obj
    cur = obj
    # Split on dots while preserving bracket indices
    segments = [seg for seg in path.split(".") if seg]
    for seg in segments:
        idx_match = re.match(r"^([^\[\]]+)\[(\d+)\]$", seg)
        if idx_match:
            key, idx = idx_match.group(1), int(idx_match.group(2))
            if isinstance(cur, dict):
                cur = cur.get(key)
            else:
                return None
            if isinstance(cur, list) and 0 <= idx < len(cur):
                cur = cur[idx]
            else:
                return None
        else:
            if isinstance(cur, dict):
                cur = cur.get(seg)
            elif isinstance(cur, list) and seg.isdigit():
                idx = int(seg)
                cur = cur[idx] if 0 <= idx < len(cur) else None
            else:
                return None
        if cur is None:
            return None
    return cur


def resolve_expression_token(token: str, context: dict[str, Any]) -> Any:
    """Resolve a single expression token like '$json.summary' or '$node[\"Web\"].json.text'."""
    expr = (token or "").strip()
    if expr == "$now":
        return datetime.now(UTC).isoformat()
    if expr == "$json":
        return context.get("$json", {})
    if expr.startswith("$json."):
        return _lookup_path(context.get("$json", {}), expr[6:])
    if expr == "$vars":
        return context.get("$vars", {})
    if expr.startswith("$vars."):
        return _lookup_path(context.get("$vars", {}), expr[6:])

    node_match = _NODE_ACCESS_RE.match(expr)
    if node_match:
        node_key = node_match.group(1) or node_match.group(2)
        subpath = node_match.group(3) or ""
        node_map = context.get("$node", {})
        node_entry = node_map.get(node_key, {})
        payload = node_entry.get("json", node_entry) if isinstance(node_entry, dict) else {}
        return _lookup_path(payload, subpath)

    return None


def resolve_value(value: Any, context: dict[str, Any]) -> Any:
    """Recursively resolve n8n-style expressions across strings, lists, and dicts."""
    if isinstance(value, dict):
        return {k: resolve_value(v, context) for k, v in value.items()}
    if isinstance(value, list):
        return [resolve_value(item, context) for item in value]
    if not isinstance(value, str) or "{{" not in value:
        return value

    stripped = value.strip()
    exact_match = _EXPR_PATTERN.fullmatch(stripped)
    if exact_match:
        resolved = resolve_expression_token(exact_match.group(1), context)
        return resolved if resolved is not None else ""

    def _replace(match: re.Match) -> str:
        resolved = resolve_expression_token(match.group(1), context)
        if resolved is None:
            return ""
        if isinstance(resolved, (dict, list)):
            return json.dumps(resolved, default=str)
        return str(resolved)

    return _EXPR_PATTERN.sub(_replace, value)


_DANGEROUS_REGEX_RE = re.compile(
    r"\([^)]*[+*][^)]*\)[+*?{]"
    r"|\([^)]*\|[^)]*\)[+*]{2,}"
    r"|\\(?:[1-9])"
)


def _is_safe_regex_pattern(pattern: str) -> bool:
    if not pattern or len(pattern) > 120:
        return False
    return not bool(_DANGEROUS_REGEX_RE.search(pattern))


def evaluate_condition(left: Any, operator: str, right: Any) -> bool:
    """Safely evaluate conditional logic operators for If / Switch workflow nodes."""
    op = (operator or "equals").lower().strip()
    if op == "is_empty":
        return left is None or left == "" or left == [] or left == {}
    if op == "is_not_empty":
        return not (left is None or left == "" or left == [] or left == {})

    left_str = "" if left is None else str(left)
    right_str = "" if right is None else str(right)

    if op in ("equals", "=="):
        return left_str.lower() == right_str.lower()
    if op in ("not_equals", "!="):
        return left_str.lower() != right_str.lower()
    if op == "contains":
        return right_str.lower() in left_str.lower()
    if op == "not_contains":
        return right_str.lower() not in left_str.lower()
    if op in ("gt", "lt", "gte", "lte"):
        try:
            lf = float(left)
            rf = float(right)
            if op == "gt":
                return lf > rf
            if op == "lt":
                return lf < rf
            if op == "gte":
                return lf >= rf
            return lf <= rf
        except (TypeError, ValueError):
            return False
    if op == "regex":
        if not _is_safe_regex_pattern(right_str):
            return False
        try:
            return bool(re.search(right_str, left_str[:8192], flags=re.IGNORECASE))
        except re.error:
            return False
    return False
