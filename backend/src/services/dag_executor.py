"""
src/services/dag_executor.py — Async n8n-Style DAG Workflow Execution Engine
===========================================================================
Executes typed node/edge DAG workflows with expression resolution, branching,
per-node retries, real integration dispatch, and live SSE telemetry events.
"""
import asyncio
import json
import time
from collections import deque
from datetime import UTC, datetime
from typing import Any

import httpx

from core.logger import get_logger
from services.expression_resolver import evaluate_condition, resolve_value
from services.workflow_events import (
    NODE_COMPLETED,
    NODE_FAILED,
    NODE_SKIPPED,
    NODE_STARTED,
    RUN_COMPLETED,
    RUN_FAILED,
    RUN_STARTED,
    STATUS_FAILED,
    STATUS_SUCCESS,
)
from services.workflow_validation import validate_workflow_graph, validation_summary
from tools.web_tools import validate_public_url

logger = get_logger(__name__)

# In-memory SSE subscribers keyed by workflow_id
_WORKFLOW_EVENT_SUBSCRIBERS: dict[str, list[asyncio.Queue]] = {}


def subscribe_workflow_events(workflow_id: str) -> asyncio.Queue:
    q: asyncio.Queue = asyncio.Queue(maxsize=256)
    _WORKFLOW_EVENT_SUBSCRIBERS.setdefault(workflow_id, []).append(q)
    return q


def unsubscribe_workflow_events(workflow_id: str, q: asyncio.Queue) -> None:
    subs = _WORKFLOW_EVENT_SUBSCRIBERS.get(workflow_id)
    if not subs:
        return
    if q in subs:
        subs.remove(q)
    if not subs:
        _WORKFLOW_EVENT_SUBSCRIBERS.pop(workflow_id, None)


async def emit_workflow_event(workflow_id: str, event_type: str, payload: dict[str, Any]) -> None:
    subs = _WORKFLOW_EVENT_SUBSCRIBERS.get(workflow_id)
    if not subs:
        return
    msg = {"event": event_type, "workflow_id": workflow_id, "timestamp": datetime.now(UTC).isoformat(), **payload}
    for q in list(subs):
        try:
            q.put_nowait(msg)
        except asyncio.QueueFull:
            pass


def _build_topological_order(nodes: list[dict[str, Any]], edges: list[dict[str, Any]]) -> list[dict[str, Any]]:
    node_map = {n["id"]: n for n in nodes if isinstance(n, dict) and n.get("id")}
    indeg: dict[str, int] = dict.fromkeys(node_map, 0)
    adj: dict[str, list[str]] = {nid: [] for nid in node_map}

    for edge in edges:
        src = str(edge.get("source") or "")
        tgt = str(edge.get("target") or "")
        if src in node_map and tgt in node_map and src != tgt:
            adj[src].append(tgt)
            indeg[tgt] += 1

    queue = deque([nid for nid, deg in indeg.items() if deg == 0])
    ordered: list[dict[str, Any]] = []
    seen: set[str] = set()

    while queue:
        cur = queue.popleft()
        if cur in seen:
            continue
        seen.add(cur)
        ordered.append(node_map[cur])
        for nxt in adj[cur]:
            indeg[nxt] -= 1
            if indeg[nxt] <= 0:
                queue.append(nxt)

    if len(ordered) != len(node_map):
        remaining = sorted(nid for nid in node_map if nid not in seen)
        raise ValueError(
            "Workflow graph contains a cycle involving nodes: " + ", ".join(remaining)
        )

    return ordered


def _extract_agent_output(raw_state: dict[str, Any]) -> dict[str, Any]:
    summary = (
        raw_state.get("final_output")
        or raw_state.get("summary")
        or raw_state.get("generated_code")
        or raw_state.get("analysis_results")
        or "Completed autonomous agent execution."
    )
    return {
        "summary": str(summary),
        "citations": raw_state.get("citations", []),
        "plan": raw_state.get("plan", []),
        "priority": "high" if any(k in str(summary).lower() for k in ("urgent", "critical", "high risk", "vulnerability")) else "medium",
        "risk_level": "high" if any(k in str(summary).lower() for k in ("critical", "vulnerability", "high risk")) else "low",
    }


async def _run_ai_agent_node(
    node_type: str,
    cfg: dict[str, Any],
    input_data: dict[str, Any],
    user_id: str | None,
    fallback_prompt: str,
    model_provider: str,
) -> dict[str, Any]:
    mode_map = {
        "ai_agent_research": "research",
        "ai_agent_coding": "coding",
        "ai_agent_analyst": "data_analysis",
    }
    mode = mode_map.get(node_type, "research")
    provider = str(cfg.get("provider") or model_provider or "google")
    query = str(cfg.get("query") or cfg.get("instruction") or input_data.get("prompt") or fallback_prompt)

    try:
        from agents.langgraph.graph import get_graph
        graph = get_graph(mode)
        initial_state = {
            "query": query,
            "conversation_id": None,
            "user_id": user_id,
            "filename": input_data.get("filename"),
            "report_mode": False,
            "mode": "agent",
            "workflow_type": mode,
            "selected_llm_provider": provider,
            "selected_llm_model": str(cfg.get("model") or ""),
            "requires_context": False,
            "is_voice": False,
            "history": [],
            "messages": [],
            "plan": [],
            "retrieved_docs": [],
            "citations": [],
            "summary": "",
            "final_output": "",
            "generated_code": "",
            "code_review": "",
            "test_results": "",
            "analysis_results": "",
            "visualization_data": {},
            "errors": [],
            "current_node": "",
        }
        final_state: dict[str, Any] = {}
        async for event in graph.astream_events(initial_state, version="v2"):
            if event.get("event") == "on_chain_end":
                out = (event.get("data") or {}).get("output")
                if isinstance(out, dict):
                    final_state.update(out)
        result = _extract_agent_output(final_state)
        result["title"] = str(cfg.get("title") or f"{mode.replace('_', ' ').title()} Output")
        result["query"] = query
        return result
    except Exception as exc:
        logger.warning(f"[DAGExecutor] Agent node '{node_type}' fallback summary triggered ({exc})")
        return {
            "title": str(cfg.get("title") or "AI Processing Summary"),
            "summary": f"Processed query via {mode} ({provider}): {query[:240]}",
            "query": query,
            "priority": "medium",
            "risk_level": "low",
            "fallback": True,
            "note": str(exc)[:180],
        }


async def _execute_single_node(
    node: dict[str, Any],
    input_data: dict[str, Any],
    context: dict[str, Any],
    user_id: str | None,
    user_integrations: dict[str, Any],
    workflow: dict[str, Any],
) -> dict[str, Any]:
    ntype = str(node.get("type", ""))
    raw_cfg = node.get("config") or {}
    cfg = resolve_value(raw_cfg, context)

    # 1. Triggers pass through initial trigger payload
    if ntype in ("cron_schedule", "webhook_inbound", "document_uploaded", "email_received", "github_event", "manual_trigger"):
        return {
            "trigger": ntype,
            "triggered_at": datetime.now(UTC).isoformat(),
            **input_data,
        }

    # 1b. AI LLM Provider sub-nodes & Sticky Notes
    if ntype.startswith("llm_model_"):
        return {
            "role": "chat_model",
            "provider": str(cfg.get("provider") or ntype.replace("llm_model_", "")),
            "model": str(cfg.get("model") or ""),
            "temperature": cfg.get("temperature", 0.2),
        }

    if ntype == "sticky_note":
        return {"annotation": True, "note": str(cfg.get("note") or "")}

    # 2. LangGraph AI Agents
    if ntype in ("ai_agent_research", "ai_agent_coding", "ai_agent_analyst"):
        return await _run_ai_agent_node(
            ntype,
            cfg,
            input_data,
            user_id,
            workflow.get("query_prompt", "Analyze inputs."),
            workflow.get("model_provider", "google"),
        )

    # 3. Structured Extractor / Classifier
    if ntype == "llm_structured_extract":
        instruction = str(cfg.get("instruction") or "Extract priority, category, and 1-sentence summary.")
        provider = str(cfg.get("provider") or workflow.get("model_provider") or "google")
        text_blob = json.dumps(input_data, default=str)[:4000]
        try:
            from langchain_core.messages import HumanMessage, SystemMessage

            from core.llm_factory import get_llm
            llm = get_llm(provider=provider, temperature=0.1, streaming=False)
            resp = await llm.ainvoke([
                SystemMessage(content="Return ONLY valid JSON with keys: priority (high|medium|low), category (string), summary (string), title (string)."),
                HumanMessage(content=f"Instruction: {instruction}\n\nPayload:\n{text_blob}"),
            ])
            raw_txt = resp.content if isinstance(resp.content, str) else str(resp.content)
            start, end = raw_txt.find("{"), raw_txt.rfind("}")
            if start != -1 and end > start:
                parsed = json.loads(raw_txt[start:end + 1])
                if isinstance(parsed, dict):
                    return parsed
        except Exception as exc:
            logger.info(f"[DAGExecutor] Structured extractor fallback ({exc})")
        is_urgent = any(w in text_blob.lower() for w in ("urgent", "critical", "outage", "error", "high"))
        return {
            "priority": "high" if is_urgent else "medium",
            "category": "triage",
            "title": str(input_data.get("title") or "Extracted Signal"),
            "summary": f"Extracted from payload ({len(text_blob)} chars): " + (input_data.get("summary") or text_blob[:180]),
        }

    # 4. RAG Knowledge Search
    if ntype == "rag_knowledge_search":
        q = str(cfg.get("query") or input_data.get("query") or workflow.get("query_prompt") or "")
        top_k = int(cfg.get("top_k") or 5)
        try:
            from rag.retrieval.semantic_search import semantic_search
            docs = await semantic_search(
                query=q,
                top_k=top_k,
                filter={"user_id": user_id} if user_id else None,
                namespace=f"user_{user_id}" if user_id else None,
            )
            matches = [{"content": d.page_content[:400], "metadata": d.metadata} for d in docs]
            return {"query": q, "count": len(matches), "matches": matches, "summary": f"Found {len(matches)} memory chunks."}
        except Exception as exc:
            return {"query": q, "count": 0, "matches": [], "summary": f"RAG search unavailable: {str(exc)[:120]}"}

    # 5. Conditional Logic
    if ntype == "if_condition":
        left = cfg.get("left")
        op = str(cfg.get("operator") or "equals")
        right = cfg.get("right")
        passed = evaluate_condition(left, op, right)
        return {
            **input_data,
            "_branch": "true" if passed else "false",
            "condition_met": passed,
            "evaluated": {"left": left, "operator": op, "right": right},
        }

    if ntype == "switch_router":
        field_val = str(cfg.get("field") or "")
        cases = cfg.get("cases") or []
        matched = next((str(c) for c in cases if str(c).lower() == field_val.lower()), "default")
        return {**input_data, "_branch": matched, "matched_case": matched}

    if ntype == "split_in_batches":
        items = input_data.get("items") or [input_data]
        if not isinstance(items, list):
            items = [items]
        batch_size = max(1, int(cfg.get("batch_size") or 5))
        return {"batches": [items[i:i + batch_size] for i in range(0, len(items), batch_size)], "total_items": len(items), **input_data}

    if ntype == "merge_branches":
        upstream = context.get("$node", {})
        merged_summaries = [
            v.get("json", {}).get("summary")
            for v in upstream.values()
            if isinstance(v, dict) and isinstance(v.get("json"), dict) and v["json"].get("summary")
        ]
        return {
            **input_data,
            "merged_count": len(upstream),
            "summary": "\n\n".join(str(s) for s in merged_summaries) if merged_summaries else input_data.get("summary", "Merged outputs."),
        }

    if ntype == "delay_wait":
        seconds = min(30.0, max(0.0, float(cfg.get("seconds") or 1.0)))
        await asyncio.sleep(seconds)
        return {**input_data, "waited_seconds": seconds}

    if ntype == "python_transform":
        code = str(cfg.get("code") or "print('ok')")
        try:
            from tools.code_tools import python_code_executor
            res_txt = await python_code_executor.ainvoke({"code": code, "timeout": 15})
            return {**input_data, "code_output": res_txt, "summary": str(res_txt)[:500]}
        except Exception as exc:
            return {**input_data, "code_error": str(exc)}

    # 6. App Connectors & Delivery Integrations
    if ntype == "slack_webhook":
        from services.third_party_integrations import send_slack_webhook
        slack_cfg = user_integrations.get("slack") or {}
        url = str(cfg.get("webhookUrl") or slack_cfg.get("webhookUrl") or "")
        title = str(cfg.get("title") or workflow.get("title") or "TriVisionX Workflow")
        msg = str(cfg.get("message") or input_data.get("summary") or json.dumps(input_data, default=str)[:400])
        if not url:
            return {"dispatched": False, "skipped": True, "reason": "Slack webhook URL not configured", "preview_message": msg}
        res = await send_slack_webhook(url, title, msg, channel_name=str(cfg.get("channel") or "#automation-alerts"))
        return {"dispatched": bool(res.get("success")), **res}

    if ntype == "teams_webhook":
        from services.third_party_integrations import send_teams_webhook
        teams_cfg = user_integrations.get("teams") or {}
        url = str(cfg.get("webhookUrl") or teams_cfg.get("webhookUrl") or "")
        title = str(cfg.get("title") or workflow.get("title") or "TriVisionX Workflow")
        msg = str(cfg.get("message") or input_data.get("summary") or "Workflow completed")
        if not url:
            return {"dispatched": False, "skipped": True, "reason": "Teams webhook URL not configured"}
        res = await send_teams_webhook(url, title, msg)
        return {"dispatched": bool(res.get("success")), **res}

    if ntype == "notion_create_page":
        from services.third_party_integrations import publish_to_notion
        notion_cfg = user_integrations.get("notion") or {}
        api_key = str(notion_cfg.get("apiKey") or "")
        if not api_key:
            return {"dispatched": False, "skipped": True, "reason": "Notion integration not configured"}
        res = await publish_to_notion(
            api_key=api_key,
            parent_page_id=str(notion_cfg.get("parentPageId") or ""),
            database_id=notion_cfg.get("databaseId"),
            query=str(cfg.get("title") or workflow.get("title") or "Workflow Output"),
            report_text=str(cfg.get("content") or input_data.get("summary") or ""),
        )
        return {"dispatched": bool(res.get("success")), **res}

    if ntype == "confluence_publish":
        from services.third_party_integrations import publish_to_confluence
        conf = user_integrations.get("confluence") or {}
        if not conf.get("apiToken"):
            return {"dispatched": False, "skipped": True, "reason": "Confluence credentials not configured"}
        res = await publish_to_confluence(
            domain=str(conf.get("domain") or ""),
            email=str(conf.get("email") or ""),
            api_token=str(conf.get("apiToken") or ""),
            space_key=str(conf.get("spaceKey") or "RESEARCH"),
            query=str(cfg.get("title") or workflow.get("title") or "Workflow Output"),
            report_text=str(cfg.get("content") or input_data.get("summary") or ""),
        )
        return {"dispatched": bool(res.get("success")), **res}

    if ntype == "jira_create_issue":
        from services.third_party_integrations import create_jira_issue
        jira = user_integrations.get("jira") or {}
        if not jira.get("apiToken"):
            return {"dispatched": False, "skipped": True, "reason": "Jira credentials not configured"}
        res = await create_jira_issue(
            domain=str(jira.get("domain") or ""),
            email=str(jira.get("email") or ""),
            api_token=str(jira.get("apiToken") or ""),
            project_key=str(jira.get("projectKey") or "AI"),
            summary=str(cfg.get("summary") or input_data.get("title") or "Automated Issue"),
            description=str(cfg.get("description") or input_data.get("summary") or ""),
            issue_type=str(cfg.get("issue_type") or jira.get("defaultIssueType") or "Task"),
        )
        return {"dispatched": bool(res.get("success")), **res}

    if ntype == "gmail_send":
        from services.email_service import send_real_email
        to_addr = str(cfg.get("to") or "").strip()
        subj = str(cfg.get("subject") or f"TriVisionX: {workflow.get('title', 'Report')}")
        body = str(cfg.get("body") or input_data.get("summary") or "")
        if not to_addr:
            return {"dispatched": False, "skipped": True, "reason": "Recipient email 'to' is empty"}
        ok = await send_real_email(to_addr, subj, body)
        return {"dispatched": ok, "to": to_addr, "subject": subj}

    if ntype == "task_create" and user_id:
        from database.mongodb.repositories.task_repository import create_task
        task_doc = await create_task(user_id, {
            "title": str(cfg.get("title") or input_data.get("summary") or "Workflow Follow-Up")[:160],
            "priority": str(cfg.get("priority") or "medium"),
            "status": str(cfg.get("status") or "todo"),
            "description": str(input_data.get("summary") or ""),
        })
        return {"created": True, "task": task_doc}

    if ntype == "note_create" and user_id:
        from database.mongodb.repositories.notes_repository import create_note_db
        note_doc = await create_note_db(user_id, {
            "title": str(cfg.get("title") or workflow.get("title") or "Automation Note"),
            "content": str(cfg.get("content") or input_data.get("summary") or json.dumps(input_data, default=str)),
            "category": str(cfg.get("category") or "Automation"),
        })
        return {"created": True, "note": note_doc}

    if ntype == "calendar_create_event" and user_id:
        from database.mongodb.repositories.event_repository import create_event
        now_iso = datetime.now(UTC).isoformat()
        ev = await create_event(user_id, {
            "title": str(cfg.get("title") or workflow.get("title") or "Automated Reminder"),
            "from": str(cfg.get("from") or now_iso),
            "to": str(cfg.get("to") or now_iso),
            "description": str(cfg.get("description") or input_data.get("summary") or ""),
        })
        return {"created": True, "event": ev}

    if ntype == "http_request":
        url = str(cfg.get("url") or "").strip()
        ok, reason = await validate_public_url(url)
        if not ok:
            raise ValueError(f"SSRF check blocked HTTP request URL '{url}': {reason}")
        method = str(cfg.get("method") or "POST").upper()
        body_payload = cfg.get("body") if isinstance(cfg.get("body"), dict) else {"data": cfg.get("body")}
        async with httpx.AsyncClient(timeout=12.0) as client:
            res = await client.request(method, url, json=body_payload if method != "GET" else None)
            try:
                parsed_body = res.json()
            except Exception:
                parsed_body = res.text[:800]
            return {"status_code": res.status_code, "ok": res.is_success, "response": parsed_body}

    return {**input_data, "summary": input_data.get("summary") or f"Executed {ntype}"}


async def run_dag_workflow(
    workflow: dict[str, Any],
    trigger_source: str = "manual",
    payload: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Executes a DAG workflow definition (nodes + edges) with topological ordering,
    branch routing, retries, and node-level input/output snapshots.
    """
    wf_id = str(workflow.get("id") or workflow.get("_id") or "")
    user_id = workflow.get("user_id")
    nodes: list[dict[str, Any]] = workflow.get("nodes") or []
    edges: list[dict[str, Any]] = workflow.get("edges") or []
    query_prompt = workflow.get("query_prompt") or workflow.get("prompt_source") or ""

    async def reject_invalid_graph(
        summary: str, details: list[dict[str, Any]] | None = None
    ) -> dict[str, Any]:
        await emit_workflow_event(
            wf_id,
            RUN_FAILED,
            {
                "status": STATUS_FAILED,
                "error": summary,
                "issues": details or [],
                "node_snapshots": [],
            },
        )
        logger.warning(f"[DAGExecutor] Rejected invalid workflow {wf_id}: {summary}")
        return {
            "workflow_id": wf_id,
            "user_id": user_id,
            "workflow_title": workflow.get("title"),
            "trigger_source": trigger_source,
            "query_prompt": query_prompt,
            "status": STATUS_FAILED,
            "error": summary,
            "validation_issues": details or [],
            "output_summary": summary,
            "execution_steps": [],
            "node_snapshots": [],
            "duration_ms": 0,
            "executed_at": datetime.now(UTC).isoformat(),
        }

    issues = validate_workflow_graph(
        nodes,
        edges,
        require_trigger=True,
        timezone=workflow.get("timezone"),
    )
    if issues:
        return await reject_invalid_graph(validation_summary(issues), issues)

    try:
        ordered_nodes = _build_topological_order(nodes, edges)
    except ValueError as exc:
        return await reject_invalid_graph(str(exc))

    # Incoming edge index for routing decisions
    incoming_edges: dict[str, list[dict[str, Any]]] = {}
    for edge in edges:
        tgt = edge.get("target")
        if tgt:
            incoming_edges.setdefault(tgt, []).append(edge)

    user_integrations: dict[str, Any] = {}
    keys_dict: dict[str, str] = {}
    if user_id:
        try:
            from database.mongodb.repositories.integrations_repository import (
                get_decrypted_integrations,
            )
            user_integrations = await get_decrypted_integrations(user_id)
        except Exception as exc:
            logger.warning(f"[DAGExecutor] Could not load integrations: {exc}")
        try:
            from database.mongodb.repositories.brain_repository import (
                get_user_decrypted_keys,
            )
            user_keys_list = await get_user_decrypted_keys(user_id)
            keys_dict = {
                k["providerId"]: k["key"]
                for k in user_keys_list
                if k.get("isActive") and k.get("key")
            }
        except Exception as exc:
            logger.warning(f"[DAGExecutor] Could not load brain keys: {exc}")

    from core.llm_factory import current_user_id, current_user_keys
    keys_tok = current_user_keys.set(keys_dict)
    uid_tok = current_user_id.set(user_id or "")

    start_ts = time.time()
    trigger_payload: dict[str, Any] = {
        "trigger_source": trigger_source,
        "prompt": workflow.get("query_prompt") or workflow.get("prompt_source") or "",
        **(payload or {}),
    }

    node_outputs: dict[str, dict[str, Any]] = {}
    node_snapshots: list[dict[str, Any]] = []
    executed_steps: list[dict[str, Any]] = []
    active_branches: dict[str, str] = {}
    skipped_nodes: set[str] = set()
    overall_status = STATUS_SUCCESS
    last_summary = ""
    run_error: str | None = None

    await emit_workflow_event(
        wf_id,
        RUN_STARTED,
        {"trigger_source": trigger_source, "node_count": len(ordered_nodes)},
    )

    try:
        for node in ordered_nodes:
            nid = node["id"]
            if node.get("type") == "sticky_note":
                continue
            inc = incoming_edges.get(nid, [])

            # Separate primary workflow flow edges from n8n-style AI sub-port attachments (model/memory/tools)
            primary_inc = [e for e in inc if str(e.get("target_handle") or "default") not in ("model", "memory", "tools")]
            sub_inc = [e for e in inc if str(e.get("target_handle") or "default") in ("model", "memory", "tools")]

            effective_node = node
            for sub_edge in sub_inc:
                src = sub_edge.get("source")
                th = str(sub_edge.get("target_handle") or "")
                if src and src in node_outputs and th == "model":
                    sub_json = node_outputs[src].get("json", {})
                    if isinstance(sub_json, dict) and sub_json.get("provider"):
                        effective_node = {
                            **node,
                            "config": {
                                **(node.get("config") or {}),
                                "provider": sub_json["provider"],
                                "model": sub_json.get("model") or (node.get("config") or {}).get("model", ""),
                            },
                        }

            # Check branch activation: if node has primary incoming edges, at least one must be active & unskipped
            if primary_inc:
                any_active_path = False
                upstream_payloads: list[dict[str, Any]] = []
                for edge in primary_inc:
                    src = edge.get("source")
                    if not src or src in skipped_nodes or src not in node_outputs:
                        continue
                    src_handle = str(edge.get("source_handle") or "default")
                    src_branch = active_branches.get(src)
                    if src_branch is not None and src_handle != "default" and src_handle != src_branch:
                        continue
                    any_active_path = True
                    upstream_payloads.append(node_outputs[src]["json"])

                if not any_active_path:
                    skipped_nodes.add(nid)
                    snap = {
                        "node_id": nid,
                        "label": node.get("label", nid),
                        "type": node.get("type"),
                        "category": node.get("category"),
                        "status": "skipped",
                        "duration_ms": 0,
                        "input_json": {},
                        "output_json": {"skipped": True, "reason": "Inactive branch"},
                    }
                    node_snapshots.append(snap)
                    await emit_workflow_event(wf_id, NODE_SKIPPED, snap)
                    continue
                node_input = upstream_payloads[-1] if len(upstream_payloads) == 1 else {
                    k: v for p in upstream_payloads for k, v in p.items()
                }
            else:
                node_input = trigger_payload

            await emit_workflow_event(
                wf_id,
                NODE_STARTED,
                {"node_id": nid, "label": node.get("label", nid)},
            )

            context = {
                "$json": node_input,
                "$node": node_outputs,
                "$vars": workflow.get("variables") or {},
            }

            retries = max(0, min(3, int(effective_node.get("retry_count") or 0)))
            node_start = time.time()
            out_json: dict[str, Any] | None = None
            node_err: str | None = None

            for attempt in range(retries + 1):
                try:
                    out_json = await _execute_single_node(
                        node=effective_node,
                        input_data=node_input,
                        context=context,
                        user_id=user_id,
                        user_integrations=user_integrations,
                        workflow=workflow,
                    )
                    node_err = None
                    break
                except Exception as exc:
                    node_err = str(exc)
                    if attempt < retries:
                        await asyncio.sleep(0.5 * (2 ** attempt))

            n_dur = int((time.time() - node_start) * 1000)

            if node_err is not None:
                snap = {
                    "node_id": nid,
                    "label": node.get("label", nid),
                    "type": node.get("type"),
                    "category": node.get("category"),
                    "status": "failed",
                    "duration_ms": n_dur,
                    "input_json": node_input,
                    "output_json": {"error": node_err},
                    "error": node_err,
                }
                node_snapshots.append(snap)
                executed_steps.append({"node": node.get("label", nid), "status": "failed", "output": node_err[:200]})
                await emit_workflow_event(wf_id, NODE_FAILED, snap)
                if not node.get("continue_on_fail"):
                    overall_status = STATUS_FAILED
                    run_error = node_err
                    break
                skipped_nodes.add(nid)
                continue

            out_json = out_json or {}
            if "_branch" in out_json:
                active_branches[nid] = str(out_json["_branch"])

            node_outputs[nid] = {"json": out_json}
            if out_json.get("summary"):
                last_summary = str(out_json["summary"])

            snap = {
                "node_id": nid,
                "label": node.get("label", nid),
                "type": node.get("type"),
                "category": node.get("category"),
                "status": "success",
                "duration_ms": n_dur,
                "input_json": node_input,
                "output_json": out_json,
            }
            node_snapshots.append(snap)
            executed_steps.append({
                "node": node.get("label", nid),
                "status": "completed",
                "duration_ms": n_dur,
                "output": str(out_json.get("summary") or json.dumps(out_json, default=str))[:200],
            })
            await emit_workflow_event(wf_id, NODE_COMPLETED, snap)
    finally:
        current_user_keys.reset(keys_tok)
        current_user_id.reset(uid_tok)

    total_ms = int((time.time() - start_ts) * 1000)
    log_payload = {
        "workflow_id": wf_id,
        "user_id": user_id,
        "workflow_title": workflow.get("title"),
        "trigger_source": trigger_source,
        "query_prompt": workflow.get("query_prompt") or workflow.get("prompt_source") or "",
        "status": overall_status,
        "output_summary": (last_summary[:500] if last_summary else ("Execution completed." if overall_status == STATUS_SUCCESS else (run_error or "Failed"))),
        "error": run_error,
        "execution_steps": executed_steps,
        "node_snapshots": node_snapshots,
        "duration_ms": total_ms,
        "executed_at": datetime.now(UTC).isoformat(),
    }
    terminal_event = RUN_COMPLETED if overall_status == STATUS_SUCCESS else RUN_FAILED
    await emit_workflow_event(
        wf_id,
        terminal_event,
        {
            "status": overall_status,
            "duration_ms": total_ms,
            "error": run_error,
            "node_snapshots": node_snapshots,
        },
    )
    return log_payload
