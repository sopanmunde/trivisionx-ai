"""
src/services/workflow_compiler.py — Single-Prompt-to-DAG Workflow Compiler
========================================================================
Converts a single natural-language prompt into an executable n8n-grade node/edge DAG
aligned with TriVisionX's LangGraph agents, logic routers, and app integrations.
"""
import asyncio
import json
import re
from collections import deque
from typing import Any

from core.logger import get_logger
from schemas.workflow import (
    CredentialRequirement,
    WorkflowCompileResponse,
    WorkflowEdge,
    WorkflowNode,
    WorkflowNodePosition,
)

logger = get_logger(__name__)


NODE_CATALOG: list[dict[str, Any]] = [
    # ── Triggers ──
    {
        "type": "cron_schedule",
        "label": "Schedule (Cron)",
        "category": "trigger",
        "description": "Triggers workflow automatically on a cron schedule (e.g. daily 9am).",
        "default_config": {"cron_expression": "0 9 * * 1-5", "timezone": "UTC"},
    },
    {
        "type": "webhook_inbound",
        "label": "Webhook Trigger",
        "category": "trigger",
        "description": "Starts workflow immediately when external services POST JSON to its webhook URL.",
        "default_config": {"method": "POST", "auth_mode": "token"},
    },
    {
        "type": "document_uploaded",
        "label": "Document Uploaded",
        "category": "trigger",
        "description": "Fires whenever a new PDF, DOCX, or file is ingested into TriVisionX.",
        "default_config": {"file_types": [".pdf", ".docx", ".md"]},
    },
    {
        "type": "email_received",
        "label": "Inbound Email",
        "category": "trigger",
        "description": "Receives forwarded email payloads through this workflow's signed webhook endpoint.",
        "default_config": {"label": "Inbox", "query": ""},
    },
    {
        "type": "github_event",
        "label": "GitHub PR / Push",
        "category": "trigger",
        "description": "Receives pull_request or push payloads through this workflow's signed webhook endpoint.",
        "default_config": {"events": ["pull_request.opened", "pull_request.synchronize"]},
    },
    {
        "type": "manual_trigger",
        "label": "Manual Trigger",
        "category": "trigger",
        "description": "Run manually on demand from Studio or API.",
        "default_config": {},
    },
    # ── AI & LangGraph Nodes ──
    {
        "type": "ai_agent_research",
        "label": "AI Research Agent",
        "category": "ai",
        "description": "Runs TriVisionX LangGraph deep-research + web search + citations pipeline.",
        "default_config": {"provider": "google", "query": "{{ $json.prompt }}"},
    },
    {
        "type": "ai_agent_coding",
        "label": "AI Coding & Audit",
        "category": "ai",
        "description": "Runs LangGraph code generation, review, and sandbox testing.",
        "default_config": {"provider": "anthropic", "query": "{{ $json.prompt }}"},
    },
    {
        "type": "ai_agent_analyst",
        "label": "AI Data Analyst",
        "category": "ai",
        "description": "Performs quantitative reasoning, metrics extraction, and structured insights.",
        "default_config": {"provider": "openai", "query": "{{ $json.prompt }}"},
    },
    {
        "type": "llm_structured_extract",
        "label": "AI Classifier & Extractor",
        "category": "ai",
        "description": "Extracts strict JSON fields, sentiment, or priority labels from upstream data.",
        "default_config": {
            "provider": "google",
            "instruction": "Classify priority (high/medium/low) and summarize in 2 sentences.",
            "fields": ["priority", "category", "summary"],
        },
    },
    {
        "type": "rag_knowledge_search",
        "label": "RAG Memory Search",
        "category": "ai",
        "description": "Queries your Pinecone vector store for relevant knowledge context.",
        "default_config": {"query": "{{ $json.query }}", "top_k": 5},
    },
    # ── AI LLM Provider Sub-Nodes (Connect to AI Agent Chat Model port) ──
    {
        "type": "llm_model_google",
        "label": "Google Gemini",
        "category": "ai",
        "description": "Attaches Gemini 2.5 Flash/Pro model engine to an AI Agent node.",
        "default_config": {"provider": "google", "model": "gemini-2.5-flash", "temperature": 0.2},
    },
    {
        "type": "llm_model_anthropic",
        "label": "Anthropic Claude",
        "category": "ai",
        "description": "Attaches Claude Sonnet 4 reasoning model to an AI Agent node.",
        "default_config": {"provider": "anthropic", "model": "claude-sonnet-4-20250514", "temperature": 0.2},
    },
    {
        "type": "llm_model_openai",
        "label": "OpenAI GPT-4o",
        "category": "ai",
        "description": "Attaches OpenAI GPT-4o model engine to an AI Agent node.",
        "default_config": {"provider": "openai", "model": "gpt-4o", "temperature": 0.2},
    },
    {
        "type": "llm_model_groq",
        "label": "Groq LPU",
        "category": "ai",
        "description": "Attaches ultra-fast Llama 3.3 70B on Groq LPU to an AI Agent node.",
        "default_config": {"provider": "groq", "model": "llama-3.3-70b-versatile", "temperature": 0.2},
    },
    {
        "type": "llm_model_ollama",
        "label": "Ollama Local",
        "category": "ai",
        "description": "Attaches local privacy-first Ollama model endpoint to an AI Agent node.",
        "default_config": {"provider": "ollama", "model": "llama3.2", "temperature": 0.2},
    },
    # ── Flow & Logic Nodes ──
    {
        "type": "if_condition",
        "label": "IF Router",
        "category": "logic",
        "description": "Routes execution down 'true' or 'false' branch based on payload rules.",
        "default_config": {"left": "{{ $json.priority }}", "operator": "equals", "right": "high"},
    },
    {
        "type": "switch_router",
        "label": "Switch Router",
        "category": "logic",
        "description": "Multi-branch routing based on matching categories.",
        "default_config": {"field": "{{ $json.category }}", "cases": ["urgent", "normal"]},
    },
    {
        "type": "split_in_batches",
        "label": "Split / Loop Items",
        "category": "logic",
        "description": "Chunks array payloads or prepares batch iterations.",
        "default_config": {"batch_size": 5},
    },
    {
        "type": "merge_branches",
        "label": "Merge Branches",
        "category": "logic",
        "description": "Combines outputs from parallel upstream nodes into a unified object.",
        "default_config": {"mode": "combine"},
    },
    {
        "type": "python_transform",
        "label": "Python Code Sandbox",
        "category": "logic",
        "description": "Executes isolated AST-checked Python script to transform payload JSON.",
        "default_config": {"code": "import json\nprint(json.dumps({'transformed': True}))"},
    },
    {
        "type": "delay_wait",
        "label": "Wait / Delay",
        "category": "logic",
        "description": "Pauses branch execution for a configured interval before continuing.",
        "default_config": {"seconds": 3},
    },
    # ── App Connectors & Delivery ──
    {
        "type": "slack_webhook",
        "label": "Slack Message",
        "category": "integration",
        "description": "Posts rich Block Kit summary to your configured Slack channel.",
        "default_config": {"channel": "#ops-alerts", "title": "{{ $json.title }}", "message": "{{ $json.summary }}"},
    },
    {
        "type": "composio_action",
        "label": "Composio App Action",
        "category": "integration",
        "description": "Executes an OAuth-connected Composio action across 500+ apps (Gmail, Slack, Notion, GitHub, Jira).",
        "default_config": {
            "app": "gmail",
            "action_slug": "GMAIL_FETCH_EMAILS",
            "connected_account_id": "",
            "arguments": {"query": "is:unread", "max_results": 10},
        },
    },
    {
        "type": "teams_webhook",
        "label": "MS Teams Card",
        "category": "integration",
        "description": "Sends an Adaptive Card update to Microsoft Teams.",
        "default_config": {"title": "{{ $json.title }}", "message": "{{ $json.summary }}"},
    },
    {
        "type": "jira_create_issue",
        "label": "Create Jira Ticket",
        "category": "integration",
        "description": "Opens a structured Jira issue in your configured project.",
        "default_config": {"summary": "{{ $json.summary }}", "description": "{{ $json.details }}", "issue_type": "Task"},
    },
    {
        "type": "notion_create_page",
        "label": "Create Notion Page",
        "category": "integration",
        "description": "Publishes formatted AI report blocks directly into Notion.",
        "default_config": {"title": "{{ $json.title }}", "content": "{{ $json.summary }}"},
    },
    {
        "type": "confluence_publish",
        "label": "Publish Confluence",
        "category": "integration",
        "description": "Creates an Atlassian Confluence page from workflow insights.",
        "default_config": {"title": "{{ $json.title }}", "content": "{{ $json.summary }}"},
    },
    {
        "type": "gmail_send",
        "label": "Send Email Digest",
        "category": "integration",
        "description": "Dispatches an automated SMTP / Gmail report to recipients.",
        "default_config": {"to": "", "subject": "TriVisionX Digest: {{ $json.title }}", "body": "{{ $json.summary }}"},
    },
    {
        "type": "task_create",
        "label": "Create Workspace Task",
        "category": "integration",
        "description": "Adds an actionable follow-up item to TriVisionX Task Board.",
        "default_config": {"title": "{{ $json.summary }}", "priority": "high", "status": "todo"},
    },
    {
        "type": "note_create",
        "label": "Save Note",
        "category": "integration",
        "description": "Persists structured workflow output into TriVisionX Notes.",
        "default_config": {"title": "{{ $json.title }}", "content": "{{ $json.summary }}", "category": "Automation"},
    },
    {
        "type": "calendar_create_event",
        "label": "Schedule Event",
        "category": "integration",
        "description": "Books an automated event in TriVisionX Calendar.",
        "default_config": {"title": "{{ $json.title }}", "description": "{{ $json.summary }}"},
    },
    {
        "type": "http_request",
        "label": "HTTP Webhook Call",
        "category": "integration",
        "description": "Sends an SSRF-validated HTTPS POST/GET request to an external API.",
        "default_config": {"method": "POST", "url": "https://httpbin.org/post", "body": "{{ $json }}"},
    },
    {
        "type": "sticky_note",
        "label": "Sticky Note",
        "category": "integration",
        "description": "Canvas annotation card to document workflow sections (skipped at runtime).",
        "default_config": {"note": "Explain this automation branch or credential note here.", "color": "amber"},
    },
]

_NODE_RUNTIME_META: dict[str, dict[str, Any]] = {
    "cron_schedule": {
        "available": True,
        "required_config": ["cron_expression"],
        "dispatch": "scheduler",
    },
    "webhook_inbound": {
        "available": True,
        "required_config": [],
        "dispatch": "webhook",
    },
    "document_uploaded": {
        "available": True,
        "required_config": [],
        "dispatch": "event",
    },
    "email_received": {
        "available": True,
        "required_config": [],
        "dispatch": "webhook",
    },
    "github_event": {
        "available": True,
        "required_config": [],
        "dispatch": "webhook",
    },
    "manual_trigger": {
        "available": True,
        "required_config": [],
        "dispatch": "manual",
    },
    "http_request": {
        "available": True,
        "required_config": ["url"],
        "dispatch": "direct",
    },
    "gmail_send": {
        "available": True,
        "required_config": ["to"],
        "dispatch": "direct",
    },
    "python_transform": {
        "available": True,
        "required_config": ["code"],
        "dispatch": "direct",
    },
    "composio_action": {
        "available": True,
        "required_config": ["app", "action_slug"],
        "dispatch": "composio",
    },
}

for _catalog_node in NODE_CATALOG:
    _catalog_node.update(_NODE_RUNTIME_META.get(_catalog_node["type"], {}))
    _catalog_node.setdefault("available", True)
    _catalog_node.setdefault("required_config", [])
    _catalog_node.setdefault("dispatch", "direct")

CATALOG_BY_TYPE: dict[str, dict[str, Any]] = {item["type"]: item for item in NODE_CATALOG}


BLUEPRINT_TEMPLATES: list[dict[str, Any]] = [
    {
        "id": "tpl_pr_audit",
        "title": "Autonomous PR Security & Slack Guardian",
        "category": "DevOps",
        "prompt": "When a GitHub PR opens, audit the diff with AI Coding Agent powered by Claude, check risk severity with IF Router, open a Jira ticket if risky, and alert Slack #engineering.",
        "trigger_type": "webhook",
        "nodes": [
            {"id": "n1", "type": "github_event", "label": "GitHub PR Trigger", "category": "trigger", "position": {"x": 60, "y": 140}, "config": {"events": ["pull_request.opened"]}},
            {"id": "n2", "type": "ai_agent_coding", "label": "AI Coding & Audit", "category": "ai", "position": {"x": 380, "y": 130}, "config": {"provider": "anthropic", "query": "Audit PR diff for security and bugs: {{ $json.diff_summary }}"}},
            {"id": "llm_1", "type": "llm_model_anthropic", "label": "Anthropic Claude", "category": "ai", "position": {"x": 425, "y": 330}, "config": {"provider": "anthropic", "model": "claude-sonnet-4-20250514", "temperature": 0.2}},
            {"id": "n3", "type": "if_condition", "label": "High Risk Check", "category": "logic", "position": {"x": 740, "y": 135}, "config": {"left": "{{ $json.risk_level }}", "operator": "equals", "right": "high"}},
            {"id": "n4", "type": "jira_create_issue", "label": "Escalate to Jira", "category": "integration", "position": {"x": 1080, "y": 45}, "config": {"summary": "PR Security Escalation", "description": "{{ $node[\"n2\"].json.summary }}"}},
            {"id": "n5", "type": "slack_webhook", "label": "Notify Slack #eng", "category": "integration", "position": {"x": 1080, "y": 235}, "config": {"channel": "#engineering", "title": "PR Review Passed", "message": "{{ $node[\"n2\"].json.summary }}"}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e_llm_1", "source": "llm_1", "target": "n2", "target_handle": "model", "label": "Chat Model"},
            {"id": "e2", "source": "n2", "target": "n3"},
            {"id": "e3", "source": "n3", "target": "n4", "source_handle": "true", "label": "High Risk"},
            {"id": "e4", "source": "n3", "target": "n5", "source_handle": "false", "label": "Approved"},
        ],
    },
    {
        "id": "tpl_competitor_radar",
        "title": "Daily Competitor Intel -> Notion & Slack",
        "category": "Growth & Research",
        "prompt": "Every weekday at 9am research latest AI automation launches with Google Gemini, synthesize strategic takeaways with RAG memory, publish a Notion brief, and share in Slack.",
        "trigger_type": "cron",
        "cron_expression": "0 9 * * 1-5",
        "nodes": [
            {"id": "n1", "type": "cron_schedule", "label": "Weekdays 09:00 UTC", "category": "trigger", "position": {"x": 60, "y": 140}, "config": {"cron_expression": "0 9 * * 1-5"}},
            {"id": "n2", "type": "ai_agent_research", "label": "Web Research Agent", "category": "ai", "position": {"x": 380, "y": 65}, "config": {"provider": "google", "query": "Analyze competitor product releases & pricing updates"}},
            {"id": "llm_2", "type": "llm_model_google", "label": "Google Gemini", "category": "ai", "position": {"x": 425, "y": 255}, "config": {"provider": "google", "model": "gemini-2.5-flash", "temperature": 0.2}},
            {"id": "n3", "type": "rag_knowledge_search", "label": "Internal Memory RAG", "category": "ai", "position": {"x": 380, "y": 405}, "config": {"query": "competitive positioning roadmap", "top_k": 5}},
            {"id": "n4", "type": "merge_branches", "label": "Merge Intel", "category": "logic", "position": {"x": 740, "y": 140}, "config": {"mode": "combine"}},
            {"id": "n5", "type": "notion_create_page", "label": "Publish to Notion", "category": "integration", "position": {"x": 1070, "y": 65}, "config": {"title": "Daily Competitor Brief", "content": "{{ $node[\"n2\"].json.summary }}"}},
            {"id": "n6", "type": "slack_webhook", "label": "Post to Slack", "category": "integration", "position": {"x": 1070, "y": 235}, "config": {"channel": "#competitive-intel", "title": "Daily Market Radar", "message": "{{ $node[\"n2\"].json.summary }}"}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e_llm_2", "source": "llm_2", "target": "n2", "target_handle": "model", "label": "Chat Model"},
            {"id": "e2", "source": "n1", "target": "n3"},
            {"id": "e3", "source": "n2", "target": "n4", "target_handle": "in_1"},
            {"id": "e4", "source": "n3", "target": "n4", "target_handle": "in_2"},
            {"id": "e5", "source": "n4", "target": "n5"},
            {"id": "e6", "source": "n4", "target": "n6"},
        ],
    },
    {
        "id": "tpl_doc_pipeline",
        "title": "Document Upload -> Extract & Action Triage",
        "category": "Operations",
        "prompt": "When a document is uploaded, extract structured entities and priorities with AI, create a workspace note, and spawn high-priority tasks.",
        "trigger_type": "event",
        "event_type": "document_uploaded",
        "nodes": [
            {"id": "n1", "type": "document_uploaded", "label": "On Document Upload", "category": "trigger", "position": {"x": 60, "y": 150}, "config": {"file_types": [".pdf", ".docx"]}},
            {"id": "n2", "type": "llm_structured_extract", "label": "Extract Key Entities", "category": "ai", "position": {"x": 380, "y": 150}, "config": {"provider": "google", "instruction": "Extract priority, owners, and action items from uploaded doc."}},
            {"id": "n3", "type": "note_create", "label": "Save Summary Note", "category": "integration", "position": {"x": 700, "y": 75}, "config": {"title": "Doc Digest", "content": "{{ $node[\"n2\"].json.summary }}"}},
            {"id": "n4", "type": "task_create", "label": "Create Follow-up Task", "category": "integration", "position": {"x": 700, "y": 235}, "config": {"title": "{{ $node[\"n2\"].json.summary }}", "priority": "high"}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
            {"id": "e3", "source": "n2", "target": "n4"},
        ],
    },
]


def _layout_dag(nodes: list[WorkflowNode], edges: list[WorkflowEdge]) -> list[WorkflowNode]:
    """Compute clean non-overlapping topological (x, y) coordinates for canvas rendering."""
    if not nodes:
        return nodes
    adj: dict[str, list[str]] = {n.id: [] for n in nodes}
    indeg: dict[str, int] = {n.id: 0 for n in nodes}
    for e in edges:
        if e.source in adj and e.target in indeg and e.source != e.target:
            adj[e.source].append(e.target)
            indeg[e.target] += 1

    depth: dict[str, int] = {}
    q = deque([nid for nid, deg in indeg.items() if deg == 0])
    if not q:
        q.append(nodes[0].id)
    for nid in q:
        depth[nid] = 0

    visited: set[str] = set()
    while q:
        cur = q.popleft()
        if cur in visited:
            continue
        visited.add(cur)
        for nxt in adj.get(cur, []):
            depth[nxt] = max(depth.get(nxt, 0), depth.get(cur, 0) + 1)
            q.append(nxt)

    # Fallback depth for unreachable nodes
    for idx, n in enumerate(nodes):
        if n.id not in depth:
            depth[n.id] = idx

    lanes: dict[int, list[WorkflowNode]] = {}
    for n in nodes:
        col = depth[n.id]
        lanes.setdefault(col, []).append(n)

    for col, col_nodes in lanes.items():
        count = len(col_nodes)
        start_y = 180 - ((count - 1) * 165) / 2
        for row_idx, node in enumerate(col_nodes):
            node.position = WorkflowNodePosition(
                x=float(70 + col * 320),
                y=float(max(50, start_y + row_idx * 165)),
            )
    return nodes


def _build_credential_requirements(nodes: list[WorkflowNode], user_integrations: dict[str, Any], active_providers: set[str]) -> list[CredentialRequirement]:
    reqs: list[CredentialRequirement] = []
    seen: set[str] = set()

    for n in nodes:
        ntype = n.type
        if ntype in ("ai_agent_research", "ai_agent_coding", "ai_agent_analyst", "llm_structured_extract"):
            prov = str(n.config.get("provider", "google")).lower()
            key = f"llm:{prov}"
            if key not in seen:
                seen.add(key)
                reqs.append(CredentialRequirement(
                    key=key,
                    label=f"{prov.title()} LLM Key",
                    category="Brain Vault",
                    configured=prov in active_providers or prov == "ollama",
                ))
        elif ntype == "slack_webhook" and "slack" not in seen:
            seen.add("slack")
            reqs.append(CredentialRequirement(key="slack", label="Slack Incoming Webhook", category="Integration", configured=bool((user_integrations.get("slack") or {}).get("enabled"))))
        elif ntype == "teams_webhook" and "teams" not in seen:
            seen.add("teams")
            reqs.append(CredentialRequirement(key="teams", label="MS Teams Webhook", category="Integration", configured=bool((user_integrations.get("teams") or {}).get("enabled"))))
        elif ntype == "jira_create_issue" and "jira" not in seen:
            seen.add("jira")
            reqs.append(CredentialRequirement(key="jira", label="Atlassian Jira API", category="Integration", configured=bool((user_integrations.get("jira") or {}).get("enabled"))))
        elif ntype == "notion_create_page" and "notion" not in seen:
            seen.add("notion")
            reqs.append(CredentialRequirement(key="notion", label="Notion API Token", category="Integration", configured=bool((user_integrations.get("notion") or {}).get("enabled"))))
        elif ntype == "confluence_publish" and "confluence" not in seen:
            seen.add("confluence")
            reqs.append(CredentialRequirement(key="confluence", label="Confluence API", category="Integration", configured=bool((user_integrations.get("confluence") or {}).get("enabled"))))
        elif ntype == "composio_action":
            app_slug = str(n.config.get("app") or "").lower().strip()
            comp_key = f"composio:{app_slug}"
            if app_slug and comp_key not in seen:
                seen.add(comp_key)
                connected_map = user_integrations.get("composio_connected_apps") or {}
                reqs.append(CredentialRequirement(
                    key=comp_key,
                    label=f"Composio {app_slug.title()} OAuth",
                    category="Composio OAuth",
                    configured=bool(connected_map.get(app_slug)),
                ))
    return reqs


def _heuristic_compile(prompt: str, provider: str) -> dict[str, Any]:
    """Deterministic NLP fallback compiler ensuring every prompt compiles cleanly even offline."""
    p = prompt.lower()

    # 1. Determine Trigger
    cron_expr = "0 9 * * 1-5"
    trigger_type = "manual"
    event_type = "document_uploaded"
    trigger_node = {
        "id": "trigger_1",
        "type": "manual_trigger",
        "label": "Manual Trigger",
        "category": "trigger",
        "config": {},
        "description": "Triggered on demand from TriVisionX Studio.",
    }

    if any(k in p for k in ("every morning", "daily", "every day", "weekday", "every hour", "schedule", "cron", "every monday", "8am", "9am")):
        trigger_type = "cron"
        if "every hour" in p or "hourly" in p:
            cron_expr = "0 * * * *"
        elif "every monday" in p or "weekly" in p:
            cron_expr = "0 8 * * 1"
        elif "8am" in p or "8 am" in p:
            cron_expr = "0 8 * * *"
        else:
            cron_expr = "0 9 * * *"
        trigger_node = {
            "id": "trigger_1",
            "type": "cron_schedule",
            "label": "Cron Schedule",
            "category": "trigger",
            "config": {"cron_expression": cron_expr, "timezone": "UTC"},
            "description": f"Scheduled trigger ({cron_expr}).",
        }
    elif any(k in p for k in ("webhook", "http post", "api call", "github", "pull request", "pr ")):
        trigger_type = "webhook"
        is_gh = any(k in p for k in ("github", "pull request", "pr "))
        trigger_node = {
            "id": "trigger_1",
            "type": "github_event" if is_gh else "webhook_inbound",
            "label": "GitHub PR Trigger" if is_gh else "Webhook Trigger",
            "category": "trigger",
            "config": {"events": ["pull_request.opened"]} if is_gh else {"method": "POST"},
            "description": "Incoming webhook listener trigger.",
        }
    elif any(k in p for k in ("upload", "pdf", "document", "file")):
        trigger_type = "event"
        event_type = "document_uploaded"
        trigger_node = {
            "id": "trigger_1",
            "type": "document_uploaded",
            "label": "Document Uploaded",
            "category": "trigger",
            "config": {"file_types": [".pdf", ".docx", ".md"]},
            "description": "Fires automatically on document ingestion.",
        }
    elif any(k in p for k in ("email", "inbox", "gmail", "unread")):
        trigger_type = "webhook"
        trigger_node = {
            "id": "trigger_1",
            "type": "email_received",
            "label": "Inbound Email",
            "category": "trigger",
            "config": {"label": "Inbox"},
            "description": "Triggers on incoming email payloads.",
        }

    nodes: list[dict[str, Any]] = [trigger_node]
    edges: list[dict[str, Any]] = []
    last_id = "trigger_1"
    idx = 2

    # 2. Optional RAG step
    if any(k in p for k in ("memory", "knowledge", "rag", "docs", "vector", "pinecone")):
        nid = f"node_{idx}"
        idx += 1
        nodes.append({
            "id": nid,
            "type": "rag_knowledge_search",
            "label": "RAG Memory Search",
            "category": "ai",
            "config": {"query": prompt[:140], "top_k": 5},
            "description": "Retrieves internal workspace memory context.",
        })
        edges.append({"id": f"e_{last_id}_{nid}", "source": last_id, "target": nid})
        last_id = nid

    # 3. Primary AI Agent node
    wf_type = "research"
    ai_type = "ai_agent_research"
    ai_label = "AI Research Agent"
    if any(k in p for k in ("code", "pr ", "pull request", "audit", "github", "bug", "test", "review")):
        wf_type = "coding"
        ai_type = "ai_agent_coding"
        ai_label = "AI Coding & Audit"
    elif any(k in p for k in ("analyze", "analytics", "metric", "csv", "data", "revenue", "trend")):
        wf_type = "data_analysis"
        ai_type = "ai_agent_analyst"
        ai_label = "AI Data Analyst"
    elif any(k in p for k in ("classify", "extract", "triage", "sentiment", "urgent", "priority", "json")):
        ai_type = "llm_structured_extract"
        ai_label = "AI Classifier & Extractor"

    ai_id = f"node_{idx}"
    idx += 1
    nodes.append({
        "id": ai_id,
        "type": ai_type,
        "label": ai_label,
        "category": "ai",
        "config": {
            "provider": provider or "google",
            "query": prompt,
            "instruction": prompt if ai_type == "llm_structured_extract" else "",
        },
        "description": f"Processes upstream payload via {ai_label}.",
    })
    edges.append({"id": f"e_{last_id}_{ai_id}", "source": last_id, "target": ai_id})
    last_id = ai_id

    # 4. Optional Python Sandbox step
    if "python" in p or "script" in p or "transform" in p:
        py_id = f"node_{idx}"
        idx += 1
        nodes.append({
            "id": py_id,
            "type": "python_transform",
            "label": "Python Transform",
            "category": "logic",
            "config": {"code": "import json\nprint(json.dumps({'status': 'transformed'}))"},
            "description": "Runs sandboxed Python post-processing.",
        })
        edges.append({"id": f"e_{last_id}_{py_id}", "source": last_id, "target": py_id})
        last_id = py_id

    # 5. Optional Conditional Branch
    has_branch = any(k in p for k in ("if ", "urgent", "risk", "priority", "when ", "threshold"))
    branch_parent = last_id
    if has_branch:
        cond_id = f"node_{idx}"
        idx += 1
        nodes.append({
            "id": cond_id,
            "type": "if_condition",
            "label": "Priority / Risk Gate",
            "category": "logic",
            "config": {"left": "{{ $json.priority }}", "operator": "contains", "right": "high"},
            "description": "Routes urgent/high items cleanly.",
        })
        edges.append({"id": f"e_{last_id}_{cond_id}", "source": last_id, "target": cond_id})
        branch_parent = cond_id

    # 6. Action / Delivery Integrations mentioned in prompt
    destinations: list[tuple[str, str, dict[str, Any]]] = []
    if "slack" in p:
        destinations.append(("slack_webhook", "Post to Slack", {"channel": "#automation-alerts", "title": "{{ $json.title }}", "message": f"{{{{ $node[\"{ai_id}\"].json.summary }}}}"}))
    if "teams" in p:
        destinations.append(("teams_webhook", "Notify MS Teams", {"title": "{{ $json.title }}", "message": f"{{{{ $node[\"{ai_id}\"].json.summary }}}}"}))
    if "jira" in p or "ticket" in p:
        destinations.append(("jira_create_issue", "Create Jira Ticket", {"summary": f"Automated Escalation: {{{{ $node[\"{ai_id}\"].json.title }}}}", "description": f"{{{{ $node[\"{ai_id}\"].json.summary }}}}", "issue_type": "Task"}))
    if "notion" in p:
        destinations.append(("notion_create_page", "Publish to Notion", {"title": f"{{{{ $node[\"{ai_id}\"].json.title }}}}", "content": f"{{{{ $node[\"{ai_id}\"].json.summary }}}}"}))
    if "confluence" in p:
        destinations.append(("confluence_publish", "Publish Confluence", {"title": f"{{{{ $node[\"{ai_id}\"].json.title }}}}", "content": f"{{{{ $node[\"{ai_id}\"].json.summary }}}}"}))
    if any(k in p for k in ("send email", "mail digest", "email me", "notify by email", "gmail")):
        destinations.append(("gmail_send", "Send Email Digest", {"to": "", "subject": "TriVisionX Workflow Report", "body": f"{{{{ $node[\"{ai_id}\"].json.summary }}}}"}))
    if "task" in p or "todo" in p:
        destinations.append(("task_create", "Create Task", {"title": f"{{{{ $node[\"{ai_id}\"].json.summary }}}}", "priority": "high"}))
    if "http" in p or "api" in p or "endpoint" in p:
        destinations.append(("http_request", "HTTP Request", {"method": "POST", "url": "https://httpbin.org/post", "body": "{{ $json }}"}))

    if not destinations:
        destinations.append(("note_create", "Save Output Note", {"title": "Automation Output", "content": f"{{{{ $node[\"{ai_id}\"].json.summary }}}}"}))

    for d_idx, (d_type, d_label, d_cfg) in enumerate(destinations):
        did = f"node_{idx}"
        idx += 1
        nodes.append({
            "id": did,
            "type": d_type,
            "label": d_label,
            "category": "integration",
            "config": d_cfg,
            "description": f"Dispatches workflow result via {d_label}.",
        })
        if has_branch:
            handle = "true" if d_idx == 0 else "false"
            edges.append({
                "id": f"e_{branch_parent}_{did}",
                "source": branch_parent,
                "target": did,
                "source_handle": handle,
                "label": "Match" if handle == "true" else "Standard",
            })
        else:
            edges.append({"id": f"e_{branch_parent}_{did}", "source": branch_parent, "target": did})

    clean_title = prompt.strip().rstrip(".")
    if len(clean_title) > 58:
        clean_title = clean_title[:55].rsplit(" ", 1)[0] + "..."

    return {
        "title": clean_title.capitalize() or "Autonomous AI Workflow",
        "description": f"Compiled from single prompt: \"{prompt[:200]}\"",
        "trigger_type": trigger_type,
        "cron_expression": cron_expr,
        "event_type": event_type,
        "workflow_type": wf_type,
        "query_prompt": prompt,
        "nodes": nodes,
        "edges": edges,
        "compiler_notes": "Compiled into structured trigger -> AI reasoning -> logic -> action DAG.",
    }


def _extract_json_block(text: str) -> dict[str, Any] | None:
    raw = (text or "").strip()
    fence = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", raw, flags=re.DOTALL)
    candidate = fence.group(1) if fence else raw
    start = candidate.find("{")
    end = candidate.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return None
    try:
        parsed = json.loads(candidate[start:end + 1])
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None


async def compile_prompt_to_workflow(
    prompt: str,
    provider: str = "google",
    model: str | None = None,
    user_integrations: dict[str, Any] | None = None,
    active_providers: set[str] | None = None,
    user_keys: dict[str, str] | None = None,
) -> WorkflowCompileResponse:
    """
    Compiles one natural-language prompt into an executable TriVisionX DAG.
    Uses user's configured LLM when available; falls back cleanly to heuristic compiler.
    """
    user_integrations = user_integrations or {}
    active_providers = active_providers or set()
    compiled_dict: dict[str, Any] | None = None
    notes_suffix = ""

    catalog_summary = ", ".join(f"{n['type']} ({n['category']})" for n in NODE_CATALOG)
    system_prompt = (
        "You are the TriVisionX Single-Prompt Workflow Architect. Convert the user's automation goal into ONE valid JSON DAG.\n"
        f"Available node types ONLY: {catalog_summary}.\n"
        "Return STRICT JSON matching this structure:\n"
        "{\n"
        '  "title": "short workflow title",\n'
        '  "description": "1 sentence explanation",\n'
        '  "trigger_type": "cron" | "webhook" | "event" | "manual",\n'
        '  "cron_expression": "0 9 * * 1-5",\n'
        '  "event_type": "document_uploaded",\n'
        '  "workflow_type": "research" | "coding" | "data_analysis" | "summary",\n'
        '  "nodes": [{"id": "n1", "type": "...", "label": "...", "category": "trigger|ai|logic|integration", "config": {...}, "description": "..."}],\n'
        '  "edges": [{"id": "e1", "source": "n1", "target": "n2", "source_handle": "default|true|false", "label": "optional"}],\n'
        '  "compiler_notes": "short architecture note"\n'
        "}\n"
        "Use n8n expressions like {{ $node[\"n2\"].json.summary }} in downstream configs. Include 3 to 7 connected nodes."
    )

    if (active_providers and provider in active_providers) or (user_keys and provider in user_keys):
        try:
            from langchain_core.messages import HumanMessage, SystemMessage

            from core.llm_factory import current_user_keys, get_llm

            token = current_user_keys.set(user_keys or {})
            try:
                llm = get_llm(provider=provider or "google", model_name=model or "", temperature=0.15, streaming=False)
                ai_msg = await asyncio.wait_for(
                    llm.ainvoke([SystemMessage(content=system_prompt), HumanMessage(content=prompt)]),
                    timeout=10.0,
                )
                content = ai_msg.content if isinstance(ai_msg.content, str) else str(ai_msg.content)
                parsed = _extract_json_block(content)
                if parsed and isinstance(parsed.get("nodes"), list) and len(parsed["nodes"]) >= 2:
                    compiled_dict = parsed
                    notes_suffix = f" (LLM-synthesized via {provider or 'default'})"
            finally:
                current_user_keys.reset(token)
        except Exception as exc:
            logger.info(f"[WorkflowCompiler] Using deterministic fallback compiler ({exc})")
            notes_suffix = " (Instant deterministic compiler)"
    else:
        notes_suffix = " (Instant deterministic compiler)"

    if not compiled_dict:
        compiled_dict = _heuristic_compile(prompt, provider)

    # Sanitize & coerce nodes/edges into typed Pydantic models
    raw_nodes = compiled_dict.get("nodes", [])
    clean_nodes: list[WorkflowNode] = []
    valid_ids: set[str] = set()
    compiler_errors: list[str] = []

    for i, rn in enumerate(raw_nodes[:14]):
        if not isinstance(rn, dict):
            compiler_errors.append(f"Node #{i + 1} was not an object and was dropped.")
            continue
        ntype = str(rn.get("type", ""))
        if ntype not in CATALOG_BY_TYPE:
            compiler_errors.append(
                f"Node '{rn.get('id') or i + 1}' used unsupported type '{ntype}' and was dropped."
            )
            continue
        meta = CATALOG_BY_TYPE[ntype]
        nid = str(rn.get("id") or f"node_{i+1}")
        if nid in valid_ids:
            compiler_errors.append(f"Duplicate node id '{nid}' was dropped.")
            continue
        valid_ids.add(nid)
        raw_config = rn.get("config")
        default_config = meta.get("default_config")
        merged_cfg: dict[str, Any] = {
            **(default_config if isinstance(default_config, dict) else {}),
            **(raw_config if isinstance(raw_config, dict) else {}),
        }
        clean_nodes.append(WorkflowNode(
            id=nid,
            type=ntype,
            label=str(rn.get("label") or meta["label"])[:120],
            category=meta["category"],
            config=merged_cfg,
            description=str(rn.get("description") or meta["description"]),
        ))

    raw_edges = compiled_dict.get("edges", [])
    clean_edges: list[WorkflowEdge] = []
    for i, re_edge in enumerate(raw_edges):
        if not isinstance(re_edge, dict):
            compiler_errors.append(f"Edge #{i + 1} was not an object and was dropped.")
            continue
        src = str(re_edge.get("source", ""))
        tgt = str(re_edge.get("target", ""))
        if src in valid_ids and tgt in valid_ids and src != tgt:
            clean_edges.append(WorkflowEdge(
                id=str(re_edge.get("id") or f"edge_{i+1}"),
                source=src,
                target=tgt,
                source_handle=str(re_edge.get("source_handle") or "default"),
                target_handle=str(re_edge.get("target_handle") or "default"),
                label=re_edge.get("label"),
            ))
        else:
            compiler_errors.append(
                f"Edge '{re_edge.get('id') or i + 1}' referenced invalid endpoints and was dropped."
            )

    if not clean_edges and len(clean_nodes) > 1:
        compiler_errors.append(
            "Compiler produced no valid edges; add wires before saving or running this workflow."
        )

    clean_nodes = _layout_dag(clean_nodes, clean_edges)
    req_creds = _build_credential_requirements(clean_nodes, user_integrations, active_providers)

    return WorkflowCompileResponse(
        title=str(compiled_dict.get("title") or "Autonomous AI Workflow")[:140],
        description=str(compiled_dict.get("description") or f"Generated from prompt: {prompt[:160]}"),
        prompt_source=prompt,
        trigger_type=str(compiled_dict.get("trigger_type") or "manual"),
        cron_expression=str(compiled_dict.get("cron_expression") or "0 9 * * 1-5"),
        timezone=str(compiled_dict.get("timezone") or "UTC"),
        event_type=str(compiled_dict.get("event_type") or "document_uploaded"),
        workflow_type=str(compiled_dict.get("workflow_type") or "research"),
        query_prompt=prompt,
        model_provider=provider or "google",
        nodes=clean_nodes,
        edges=clean_edges,
        variables={"source_prompt": prompt},
        required_credentials=req_creds,
        compiler_errors=compiler_errors,
        compiler_notes=str(compiled_dict.get("compiler_notes") or "Compiled workflow DAG") + notes_suffix,
    )


def compile_structured_plan_to_dag(
    *,
    structured_plan: dict[str, Any],
    prompt: str,
    provider: str = "google",
    user_integrations: dict[str, Any] | None = None,
    active_providers: set[str] | None = None,
) -> WorkflowCompileResponse:
    """Converts a validated StructuredAutomationPlan (with Composio steps) into a React Flow DAG."""
    user_integrations = user_integrations or {}
    active_providers = active_providers or set()
    trig = structured_plan.get("trigger") or {}
    trigger_type = str(trig.get("type") or "manual")
    cron_expr = str(trig.get("cron_expression") or "0 9 * * *")
    tz = str(trig.get("timezone") or "UTC")
    event_type = str(trig.get("event_type") or "document_uploaded")

    trigger_node_map = {
        "cron": ("cron_schedule", "Cron Schedule", {"cron_expression": cron_expr, "timezone": tz}),
        "webhook": ("webhook_inbound", "Webhook Trigger", {"method": "POST", "auth_mode": "token"}),
        "event": ("document_uploaded", "Document Uploaded", {"file_types": [".pdf", ".docx", ".md"]}),
        "manual": ("manual_trigger", "Manual Trigger", {}),
    }
    trig_type, trig_label, trig_cfg = trigger_node_map.get(trigger_type, trigger_node_map["manual"])
    if isinstance(trig.get("config"), dict) and trig["config"]:
        trig_cfg = {**trig_cfg, **trig["config"]}

    nodes: list[WorkflowNode] = [
        WorkflowNode(
            id="trigger_1",
            type=trig_type,
            label=trig_label,
            category="trigger",
            config=trig_cfg,
            description=f"Triggers workflow ({trigger_type}).",
        )
    ]
    edges: list[WorkflowEdge] = []
    prev_id = "trigger_1"
    wf_type = "research"

    for idx, step in enumerate(structured_plan.get("steps") or [], 1):
        nid = str(step.get("node_id") or f"step_{idx}")
        kind = str(step.get("kind") or "composio_action")
        raw_type = str(step.get("node_type") or ("composio_action" if kind == "composio_action" else "llm_structured_extract"))
        if raw_type not in CATALOG_BY_TYPE:
            raw_type = "composio_action" if kind == "composio_action" else "ai_agent_research"
        meta = CATALOG_BY_TYPE[raw_type]
        if raw_type == "ai_agent_coding":
            wf_type = "coding"
        elif raw_type == "ai_agent_analyst":
            wf_type = "data_analysis"

        inputs = dict(step.get("inputs") or {})
        if raw_type == "composio_action":
            cfg = {
                "app": str(step.get("app") or "gmail").lower(),
                "action_slug": str(step.get("action_slug") or "GMAIL_FETCH_EMAILS").upper(),
                "connected_account_id": str(inputs.pop("connected_account_id", "") or ""),
                "arguments": inputs,
            }
            if cfg["app"] in (user_integrations.get("composio_connected_accounts") or {}):
                cfg["connected_account_id"] = str(user_integrations["composio_connected_accounts"][cfg["app"]])
        else:
            cfg = {
                **(meta.get("default_config") or {}),
                **inputs,
                **({"provider": provider} if raw_type.startswith("ai_agent_") or raw_type == "llm_structured_extract" else {}),
            }

        nodes.append(
            WorkflowNode(
                id=nid,
                type=raw_type,
                label=str(step.get("label") or meta["label"])[:120],
                category=meta["category"],
                config=cfg,
                requires_approval=bool(step.get("requires_approval", False)),
                retry_count=2 if raw_type == "composio_action" else 0,
                description=f"{step.get('app', 'system').title()}: {step.get('action_slug', raw_type)}",
            )
        )
        edges.append(
            WorkflowEdge(
                id=f"e_{prev_id}_{nid}",
                source=prev_id,
                target=nid,
            )
        )
        prev_id = nid

    nodes = _layout_dag(nodes, edges)
    req_creds = _build_credential_requirements(nodes, user_integrations, active_providers)
    return WorkflowCompileResponse(
        title=str(structured_plan.get("title") or "Composio Automation")[:140],
        description=str(structured_plan.get("summary") or f"Generated from prompt: {prompt[:160]}"),
        prompt_source=prompt,
        trigger_type=trigger_type,
        cron_expression=cron_expr,
        timezone=tz,
        event_type=event_type,
        workflow_type=wf_type,
        query_prompt=prompt,
        model_provider=provider or "google",
        nodes=nodes,
        edges=edges,
        variables={"source_prompt": prompt},
        required_credentials=req_creds,
        compiler_errors=[],
        compiler_notes="Compiled from approved LangGraph + Composio plan.",
    )

