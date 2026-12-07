"""
src/agents/langgraph/graphs/automation_architect_graph.py
=========================================================
Compiled LangGraph StateGraph that powers Mode A Prompt-to-Automation planning:
  inspect_catalog -> (clarify | plan -> validate_catalog) -> END

Guarantees:
1. Clarifies vague or under-specified prompts before planning.
2. Enforces strict StructuredAutomationPlan JSON shape via Pydantic v2.
3. Validates every Composio step strictly against the user's allowed catalog,
   rejecting any hallucinated/invented action slug.
"""
import asyncio
import json
import re
from typing import Any, Literal, TypedDict

from langgraph.graph import END, StateGraph
from langgraph.graph.state import CompiledStateGraph
from pydantic import ValidationError

from core.logger import get_logger
from schemas.workflow import (
    ClarificationAnswer,
    ClarificationQuestion,
    ClarifyResponse,
    StructuredAutomationPlan,
    StructuredPlanStep,
)
from services.composio_service import (
    CURATED_ACTIONS_BY_SLUG,
    is_destructive_composio_action,
)

logger = get_logger(__name__)

_ARCHITECT_GRAPH: CompiledStateGraph | None = None


class CatalogActionValidationError(ValueError):
    """Raised when a generated or submitted plan references an action outside the catalog."""


class AutomationArchitectState(TypedDict, total=False):
    mode: Literal["clarify", "plan"]
    prompt: str
    answers: list[dict[str, Any]]
    provider: str
    model: str
    timezone: str
    catalog_actions: list[dict[str, Any]]
    connected_apps: list[str]
    detected_integrations: list[str]
    missing_connections: list[str]
    suggested_trigger: str
    clarify_result: dict[str, Any]
    structured_plan: dict[str, Any]
    catalog_validation_errors: list[str]
    user_keys: dict[str, str]
    active_providers: list[str]


def _extract_json_object(raw: str) -> dict[str, Any] | None:
    if not raw:
        return None
    fenced = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", raw, re.IGNORECASE)
    candidate = fenced.group(1) if fenced else raw
    start, end = candidate.find("{"), candidate.rfind("}")
    if start == -1 or end <= start:
        return None
    try:
        parsed = json.loads(candidate[start : end + 1])
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None


def _detect_trigger_and_apps(prompt: str) -> tuple[str, str, list[str]]:
    lower = (prompt or "").lower()
    trigger = "manual"
    cron_expr = "0 9 * * 1-5"

    if any(w in lower for w in ("every ", "daily", "weekly", "hourly", "morning", "cron", "schedule", "8am", "9am")):
        trigger = "cron"
        if "hourly" in lower or "every hour" in lower:
            cron_expr = "0 * * * *"
        elif "every monday" in lower or "weekly" in lower:
            cron_expr = "0 9 * * 1"
        elif "8am" in lower or "8 am" in lower:
            cron_expr = "0 8 * * *"
        elif "every morning" in lower or "daily" in lower or "9am" in lower or "9 am" in lower:
            cron_expr = "0 9 * * *"
    elif any(w in lower for w in ("webhook", "github", "pull request", "pr ", "incoming payload")):
        trigger = "webhook"
    elif any(w in lower for w in ("upload", "document uploaded", "when a doc", "when file")):
        trigger = "event"

    detected: list[str] = []
    checks = (
        ("gmail", ("gmail", "unread email", "emails", "email", "inbox", "mail")),
        ("slack", ("slack", "channel", "#")),
        ("notion", ("notion", "workspace page")),
        ("github", ("github", "pull request", "repo", "pr ")),
        ("jira", ("jira", "ticket", "issue")),
        ("teams", ("teams", "ms teams")),
        ("confluence", ("confluence", "wiki")),
        ("http", ("webhook", "http", "api endpoint", "rest api")),
        ("rag", ("knowledge base", "document", "rag", "pdf", "pinecone")),
    )
    for app_key, keywords in checks:
        if any(kw in lower for kw in keywords):
            detected.append(app_key)
    return trigger, cron_expr, detected


def validate_structured_plan_against_catalog(
    plan_data: dict[str, Any],
    allowed_actions: list[dict[str, Any]] | None = None,
) -> StructuredAutomationPlan:
    """
    Validates strict StructuredAutomationPlan JSON shape AND rejects any composio_action
    not found in the supplied user/curated action catalog.
    """
    try:
        plan = StructuredAutomationPlan.model_validate(plan_data)
    except ValidationError as exc:
        raise CatalogActionValidationError(f"Invalid plan schema: {exc}") from exc

    catalog_rows = allowed_actions if allowed_actions is not None else list(CURATED_ACTIONS_BY_SLUG.values())
    allowed_by_slug = {
        str(row.get("slug") or "").upper(): row
        for row in catalog_rows
        if row.get("slug")
    }

    for step in plan.steps:
        if step.kind == "composio_action" or step.node_type == "composio_action":
            slug = step.action_slug.upper().strip()
            meta = allowed_by_slug.get(slug)
            if not meta:
                raise CatalogActionValidationError(
                    f"Action '{step.action_slug}' is not in the authorized Composio catalog."
                )
            expected_app = str(meta.get("app") or "").lower()
            if expected_app and step.app.lower() != expected_app:
                raise CatalogActionValidationError(
                    f"Action '{slug}' belongs to '{expected_app}', not '{step.app}'."
                )
            if is_destructive_composio_action(slug):
                step.requires_approval = True

    return plan


async def inspect_catalog_node(state: AutomationArchitectState) -> dict[str, Any]:
    prompt = str(state.get("prompt") or "")
    catalog_actions = list(state.get("catalog_actions") or list(CURATED_ACTIONS_BY_SLUG.values()))
    connected_apps = [str(a).lower() for a in (state.get("connected_apps") or [])]

    trigger_type, _cron_expr, detected = _detect_trigger_and_apps(prompt)
    composio_supported = {"gmail", "slack", "notion", "github", "jira"}
    missing = [
        app for app in detected
        if app in composio_supported and app not in connected_apps
    ]
    return {
        "catalog_actions": catalog_actions,
        "connected_apps": connected_apps,
        "detected_integrations": detected,
        "missing_connections": missing,
        "suggested_trigger": trigger_type,
    }


def _build_deterministic_clarifications(
    prompt: str,
    detected: list[str],
    missing_connections: list[str],
    trigger_type: str,
) -> ClarifyResponse:
    lower = prompt.lower()
    questions: list[ClarificationQuestion] = []

    if trigger_type == "manual":
        questions.append(
            ClarificationQuestion(
                id="trigger_mode",
                question="How should this automation be triggered?",
                why="Selects the trigger block (daily cron schedule, webhook, or manual run).",
                default="Daily every morning at 09:00 UTC (Cron)",
                options=[
                    "Daily every morning at 09:00 UTC (Cron)",
                    "Weekdays at 09:00 UTC (Cron)",
                    "Signed incoming Webhook",
                    "Manual on-demand run",
                ],
                required=True,
            )
        )
    elif trigger_type == "cron" and not re.search(r"\b\d{1,2}\s*(am|pm|:\d{2})\b", lower):
        questions.append(
            ClarificationQuestion(
                id="schedule_cadence",
                question="What exact time and timezone should run this schedule?",
                why="Sets the cron schedule expression and timezone accurately.",
                default="Every morning at 09:00 UTC (0 9 * * *)",
                options=[
                    "Every morning at 09:00 UTC (0 9 * * *)",
                    "Weekdays at 09:00 UTC (0 9 * * 1-5)",
                    "Every Monday at 08:00 UTC (0 8 * * 1)",
                ],
                required=True,
            )
        )

    if "slack" in detected and "#" not in lower:
        questions.append(
            ClarificationQuestion(
                id="slack_channel",
                question="Which Slack channel should receive the posted summary?",
                why="Configures the target channel argument on SLACK_SEND_MESSAGE.",
                default="#general",
                options=["#general", "#daily-digest", "#ops-alerts", "#engineering"],
                required=True,
            )
        )

    if "gmail" in detected and any(k in lower for k in ("send", "reply", "forward", "email someone")):
        questions.append(
            ClarificationQuestion(
                id="gmail_recipient",
                question="Who is the email recipient for Gmail notifications?",
                why="Required argument for GMAIL_SEND_EMAIL.",
                default="",
                options=[],
                required=True,
            )
        )

    if "notion" in detected:
        questions.append(
            ClarificationQuestion(
                id="notion_parent_id",
                question="Which Notion Parent Page or Database ID should store generated pages?",
                why="Targets the exact Notion workspace location via Composio.",
                default="Use workspace root / configured default",
                options=["Use workspace root / configured default"],
                required=False,
            )
        )

    if not detected or len(prompt.strip().split()) < 6:
        questions.append(
            ClarificationQuestion(
                id="output_destination",
                question="Which connected app should receive the processed output?",
                why="Prompt is high-level; clarifies target Composio action.",
                default="Post summary to Slack (#general)",
                options=[
                    "Post summary to Slack (#general)",
                    "Send summary via Gmail",
                    "Create a Notion page",
                    "Save TriVisionX Note & Task",
                ],
                required=True,
            )
        )

    questions.append(
        ClarificationQuestion(
            id="hitl_policy",
            question="Should outbound or destructive app actions pause for Human-in-the-Loop approval?",
            why="Protects external emails, Slack broadcasts, and writes before dispatching.",
            default="Yes — require approval before sending emails or destructive actions",
            options=[
                "Yes — require approval before sending emails or destructive actions",
                "Only require approval for email sends and deletes",
            ],
            required=True,
        )
    )

    summary = (
        f"Detected {trigger_type} automation"
        + (f" involving {', '.join(detected)}" if detected else " request (needs destination app clarification)")
        + (
            f". Note: {', '.join(missing_connections)} not yet connected in Composio OAuth."
            if missing_connections
            else "."
        )
    )
    return ClarifyResponse(
        needs_clarification=len(questions) > 0,
        summary=summary,
        questions=questions,
        detected_integrations=detected,
        missing_connections=missing_connections,
        suggested_trigger=trigger_type,
    )


async def clarify_node(state: AutomationArchitectState) -> dict[str, Any]:
    prompt = str(state.get("prompt") or "")
    answers = state.get("answers") or []
    detected = list(state.get("detected_integrations") or [])
    missing = list(state.get("missing_connections") or [])
    trigger_type = str(state.get("suggested_trigger") or "manual")

    base = _build_deterministic_clarifications(prompt, detected, missing, trigger_type)
    if answers:
        return {
            "clarify_result": ClarifyResponse(
                needs_clarification=False,
                summary="Clarifications captured. Ready to generate strict Composio plan.",
                questions=base.questions,
                detected_integrations=base.detected_integrations,
                missing_connections=base.missing_connections,
                suggested_trigger=base.suggested_trigger,
            ).model_dump()
        }

    provider = str(state.get("provider") or "google")
    active_providers = set(state.get("active_providers") or [])
    user_keys = dict(state.get("user_keys") or {})

    if active_providers and provider in active_providers:
        try:
            from langchain_core.messages import HumanMessage, SystemMessage

            from core.llm_factory import current_user_keys, get_llm

            catalog_names = ", ".join(
                f"{a.get('app')}:{a.get('slug')}" for a in (state.get("catalog_actions") or [])[:30]
            )
            tok = current_user_keys.set(user_keys)
            try:
                llm = get_llm(
                    provider=provider,
                    model_name=str(state.get("model") or ""),
                    temperature=0.1,
                    streaming=False,
                )
                sys_msg = (
                    "You are TriVisionX Automation Clarifier. Ask 1-4 concise clarifying questions "
                    "only for genuinely missing inputs (schedule timing, Slack channel, email recipient, Notion page, or HITL policy).\n"
                    f"Available Composio catalog actions: {catalog_names}.\n"
                    'Return STRICT JSON: {"summary": "...", "questions": [{"id": "...", "question": "...", "why": "...", "default": "...", "options": ["..."], "required": true}]}'
                )
                ai_msg = await asyncio.wait_for(
                    llm.ainvoke([SystemMessage(content=sys_msg), HumanMessage(content=prompt)]),
                    timeout=8.0,
                )
                raw = ai_msg.content if isinstance(ai_msg.content, str) else str(ai_msg.content)
                parsed = _extract_json_object(raw)
                if parsed and isinstance(parsed.get("questions"), list) and parsed["questions"]:
                    qs = []
                    for idx, q in enumerate(parsed["questions"][:5]):
                        if isinstance(q, dict) and q.get("question"):
                            qs.append(
                                ClarificationQuestion(
                                    id=str(q.get("id") or f"q_{idx+1}")[:48],
                                    question=str(q["question"])[:240],
                                    why=str(q.get("why") or "")[:240],
                                    default=str(q.get("default") or "")[:160],
                                    options=[str(o)[:120] for o in (q.get("options") or [])[:4]],
                                    required=bool(q.get("required", True)),
                                )
                            )
                    if qs:
                        res = ClarifyResponse(
                            needs_clarification=True,
                            summary=str(parsed.get("summary") or base.summary)[:400],
                            questions=qs,
                            detected_integrations=detected,
                            missing_connections=missing,
                            suggested_trigger=trigger_type,
                        )
                        return {"clarify_result": res.model_dump()}
            finally:
                current_user_keys.reset(tok)
        except Exception as exc:
            logger.info(f"[AutomationArchitect] Deterministic clarify fallback ({exc})")

    return {"clarify_result": base.model_dump()}


def _build_deterministic_structured_plan(
    *,
    prompt: str,
    answers: list[dict[str, Any]],
    timezone: str,
    trigger_type: str,
    cron_expr: str,
    detected: list[str],
    allowed_actions: list[dict[str, Any]],
) -> dict[str, Any]:
    lower = prompt.lower()
    ans_map = {
        str(a.get("question_id") or ""): str(a.get("answer") or "").strip()
        for a in answers
        if isinstance(a, dict)
    }

    # Apply explicit answer overrides
    trig_ans = ans_map.get("trigger_mode", "").lower()
    if "cron" in trig_ans or "daily" in trig_ans or "morning" in trig_ans:
        trigger_type = "cron"
        cron_expr = "0 9 * * *" if "morning" in trig_ans else "0 9 * * 1-5"
    elif "webhook" in trig_ans:
        trigger_type = "webhook"
    elif "manual" in trig_ans:
        trigger_type = "manual"

    cadence_ans = ans_map.get("schedule_cadence", "")
    cron_match = re.search(r"\(([0-9*/,-]+\s+[0-9*/,-]+\s+[0-9*/,-]+\s+[0-9*/,-]+\s+[0-9*/,-]+)\)", cadence_ans)
    if cron_match:
        cron_expr = cron_match.group(1)

    allowed_slugs = {str(a.get("slug") or "").upper() for a in allowed_actions}
    steps: list[StructuredPlanStep] = []
    step_num = 1
    last_summary_ref = "{{ $json.summary }}"

    # Input source Composio fetchers (e.g., unread emails / Slack history / Jira issues)
    if ("unread" in lower or "fetch email" in lower or "my email" in lower or "emails" in lower) and "GMAIL_FETCH_EMAILS" in allowed_slugs:
        fetch_id = f"step_{step_num}"
        steps.append(
            StructuredPlanStep(
                step_number=step_num,
                node_id=fetch_id,
                kind="composio_action",
                node_type="composio_action",
                app="gmail",
                action_slug="GMAIL_FETCH_EMAILS",
                label="Fetch Unread Gmail",
                inputs={"query": "is:unread" if "unread" in lower else "in:inbox", "max_results": 10},
                requires_approval=False,
            )
        )
        step_num += 1
        last_summary_ref = f'{{{{ $node["{fetch_id}"].json.data }}}}'

    # AI Processing / Summarization Step
    ai_id = f"step_{step_num}"
    if any(w in lower for w in ("code", "pr ", "pull request", "audit", "diff")):
        steps.append(
            StructuredPlanStep(
                step_number=step_num,
                node_id=ai_id,
                kind="ai_agent",
                node_type="ai_agent_coding",
                app="system",
                action_slug="AI_CODING_AUDIT",
                label="AI Coding & PR Audit",
                inputs={"query": prompt, "context": last_summary_ref},
                requires_approval=False,
            )
        )
    elif any(w in lower for w in ("summarize", "summary", "triage", "extract", "classify", "analyze")):
        steps.append(
            StructuredPlanStep(
                step_number=step_num,
                node_id=ai_id,
                kind="ai_agent",
                node_type="llm_structured_extract",
                app="system",
                action_slug="LLM_SUMMARIZE_AND_EXTRACT",
                label="Summarize & Extract Signals",
                inputs={"instruction": f"Summarize and extract key action items for: {prompt}", "data": last_summary_ref},
                requires_approval=False,
            )
        )
    else:
        steps.append(
            StructuredPlanStep(
                step_number=step_num,
                node_id=ai_id,
                kind="ai_agent",
                node_type="ai_agent_research",
                app="system",
                action_slug="AI_RESEARCH_SYNTHESIS",
                label="AI Research Synthesis",
                inputs={"query": prompt},
                requires_approval=False,
            )
        )
    step_num += 1
    ai_out_ref = f'{{{{ $node["{ai_id}"].json.summary }}}}'

    # Destination Composio Actions (strictly chosen from catalog)
    dest_ans = ans_map.get("output_destination", "").lower()
    wants_slack = "slack" in detected or "slack" in dest_ans
    wants_gmail_send = (
        ("gmail" in detected and any(w in lower for w in ("send email", "email me", "reply", "mail digest")))
        or "gmail" in dest_ans
    )
    wants_notion = "notion" in detected or "notion" in dest_ans
    wants_jira = "jira" in detected

    if wants_slack and "SLACK_SEND_MESSAGE" in allowed_slugs:
        ch = ans_map.get("slack_channel") or "#general"
        if not ch.startswith("#") and not ch.startswith("C"):
            ch = f"#{ch}"
        steps.append(
            StructuredPlanStep(
                step_number=step_num,
                node_id=f"step_{step_num}",
                kind="composio_action",
                node_type="composio_action",
                app="slack",
                action_slug="SLACK_SEND_MESSAGE",
                label=f"Post Summary to Slack ({ch})",
                inputs={"channel": ch, "text": ai_out_ref},
                requires_approval=True,
            )
        )
        step_num += 1

    if wants_notion and "NOTION_CREATE_NOTION_PAGE" in allowed_slugs:
        steps.append(
            StructuredPlanStep(
                step_number=step_num,
                node_id=f"step_{step_num}",
                kind="composio_action",
                node_type="composio_action",
                app="notion",
                action_slug="NOTION_CREATE_NOTION_PAGE",
                label="Create Notion Summary Page",
                inputs={
                    "parent_id": ans_map.get("notion_parent_id", ""),
                    "title": f'{{{{ $node["{ai_id}"].json.title }}}}',
                    "content": ai_out_ref,
                },
                requires_approval=True,
            )
        )
        step_num += 1

    if wants_gmail_send and "GMAIL_SEND_EMAIL" in allowed_slugs:
        steps.append(
            StructuredPlanStep(
                step_number=step_num,
                node_id=f"step_{step_num}",
                kind="composio_action",
                node_type="composio_action",
                app="gmail",
                action_slug="GMAIL_SEND_EMAIL",
                label="Send Summary via Gmail",
                inputs={
                    "recipient_email": ans_map.get("gmail_recipient", ""),
                    "subject": "TriVisionX Daily Automation Summary",
                    "body": ai_out_ref,
                },
                requires_approval=True,
            )
        )
        step_num += 1

    if wants_jira and "JIRA_CREATE_ISSUE" in allowed_slugs:
        steps.append(
            StructuredPlanStep(
                step_number=step_num,
                node_id=f"step_{step_num}",
                kind="composio_action",
                node_type="composio_action",
                app="jira",
                action_slug="JIRA_CREATE_ISSUE",
                label="Create Jira Escalation",
                inputs={
                    "project_key": "AI",
                    "summary": f'{{{{ $node["{ai_id}"].json.title }}}}',
                    "description": ai_out_ref,
                },
                requires_approval=True,
            )
        )
        step_num += 1

    title_raw = prompt.strip().rstrip(".")
    title = (title_raw[:57].rsplit(" ", 1)[0] + "...") if len(title_raw) > 60 else title_raw
    return {
        "title": title.capitalize() or "Composio Automation Plan",
        "summary": f"Structured Composio automation for: {prompt[:200]}",
        "trigger": {
            "type": trigger_type,
            "cron_expression": cron_expr,
            "timezone": timezone or "UTC",
            "event_type": "document_uploaded",
            "config": {"cron_expression": cron_expr, "timezone": timezone or "UTC"} if trigger_type == "cron" else {},
        },
        "steps": [s.model_dump() for s in steps],
    }


async def plan_node(state: AutomationArchitectState) -> dict[str, Any]:
    prompt = str(state.get("prompt") or "")
    answers = list(state.get("answers") or [])
    timezone = str(state.get("timezone") or "UTC")
    catalog_actions = list(state.get("catalog_actions") or list(CURATED_ACTIONS_BY_SLUG.values()))
    detected = list(state.get("detected_integrations") or [])
    trigger_type, cron_expr, _ = _detect_trigger_and_apps(prompt)

    candidate = _build_deterministic_structured_plan(
        prompt=prompt,
        answers=answers,
        timezone=timezone,
        trigger_type=trigger_type,
        cron_expr=cron_expr,
        detected=detected,
        allowed_actions=catalog_actions,
    )

    provider = str(state.get("provider") or "google")
    active_providers = set(state.get("active_providers") or [])
    user_keys = dict(state.get("user_keys") or {})

    if active_providers and provider in active_providers:
        try:
            from langchain_core.messages import HumanMessage, SystemMessage

            from core.llm_factory import current_user_keys, get_llm

            catalog_desc = [
                {
                    "app": a.get("app"),
                    "action_slug": a.get("slug"),
                    "requires_approval": bool(a.get("requires_approval")),
                    "fields": list(((a.get("input_schema") or {}).get("properties") or {}).keys()),
                }
                for a in catalog_actions[:40]
            ]
            tok = current_user_keys.set(user_keys)
            try:
                llm = get_llm(
                    provider=provider,
                    model_name=str(state.get("model") or ""),
                    temperature=0.05,
                    streaming=False,
                )
                sys_msg = (
                    "You are the TriVisionX LangGraph Automation Architect.\n"
                    "Convert the prompt into ONE STRICT JSON plan conforming exactly to:\n"
                    '{"title":"...", "summary":"...", "trigger":{"type":"cron|webhook|event|manual","cron_expression":"0 9 * * *","timezone":"UTC","event_type":"document_uploaded","config":{}}, '
                    '"steps":[{"step_number":1,"node_id":"step_1","kind":"composio_action|ai_agent|logic","node_type":"composio_action|llm_structured_extract|ai_agent_research|ai_agent_coding","app":"gmail|slack|notion|github|jira|system","action_slug":"...","label":"...","inputs":{},"requires_approval":false}]}\n'
                    f"CRITICAL RULE: For any composio_action step, ONLY pick action_slug & app from this catalog: {json.dumps(catalog_desc)}. Never invent an action_slug.\n"
                    "Mark destructive actions (GMAIL_SEND_EMAIL, SLACK_SEND_MESSAGE, NOTION_CREATE_NOTION_PAGE, GITHUB_CREATE_AN_ISSUE, JIRA_CREATE_ISSUE) with requires_approval=true."
                )
                ans_text = json.dumps(answers) if answers else "[]"
                ai_msg = await asyncio.wait_for(
                    llm.ainvoke([
                        SystemMessage(content=sys_msg),
                        HumanMessage(content=f"Goal: {prompt}\nTimezone: {timezone}\nClarifications: {ans_text}"),
                    ]),
                    timeout=10.0,
                )
                raw = ai_msg.content if isinstance(ai_msg.content, str) else str(ai_msg.content)
                parsed = _extract_json_object(raw)
                if parsed:
                    # Enforce catalog validation strictly: reject LLM hallucinated actions
                    validated = validate_structured_plan_against_catalog(parsed, catalog_actions)
                    candidate = validated.model_dump()
            finally:
                current_user_keys.reset(tok)
        except CatalogActionValidationError as val_err:
            logger.warning(f"[AutomationArchitect] LLM plan rejected by catalog guard ({val_err}); using validated deterministic plan")
        except Exception as exc:
            logger.info(f"[AutomationArchitect] Deterministic structured plan fallback ({exc})")

    return {"structured_plan": candidate}


async def validate_catalog_node(state: AutomationArchitectState) -> dict[str, Any]:
    plan_data = state.get("structured_plan") or {}
    catalog_actions = list(state.get("catalog_actions") or list(CURATED_ACTIONS_BY_SLUG.values()))
    try:
        validated = validate_structured_plan_against_catalog(plan_data, catalog_actions)
        return {
            "structured_plan": validated.model_dump(),
            "catalog_validation_errors": [],
        }
    except CatalogActionValidationError as exc:
        return {
            "catalog_validation_errors": [str(exc)],
        }


def _route_mode(state: AutomationArchitectState) -> str:
    return "clarify" if state.get("mode") == "clarify" else "plan"


def get_automation_architect_graph() -> CompiledStateGraph:
    global _ARCHITECT_GRAPH
    if _ARCHITECT_GRAPH is not None:
        return _ARCHITECT_GRAPH

    workflow = StateGraph(AutomationArchitectState)
    workflow.add_node("inspect_catalog", inspect_catalog_node)
    workflow.add_node("clarify", clarify_node)
    workflow.add_node("plan", plan_node)
    workflow.add_node("validate_catalog", validate_catalog_node)

    workflow.set_entry_point("inspect_catalog")
    workflow.add_conditional_edges(
        "inspect_catalog",
        _route_mode,
        {"clarify": "clarify", "plan": "plan"},
    )
    workflow.add_edge("clarify", END)
    workflow.add_edge("plan", "validate_catalog")
    workflow.add_edge("validate_catalog", END)

    _ARCHITECT_GRAPH = workflow.compile()
    return _ARCHITECT_GRAPH


async def run_clarify_agent(
    *,
    prompt: str,
    provider: str = "google",
    model: str | None = None,
    answers: list[ClarificationAnswer] | None = None,
    catalog_actions: list[dict[str, Any]] | None = None,
    connected_apps: list[str] | None = None,
    active_providers: set[str] | None = None,
    user_keys: dict[str, str] | None = None,
) -> dict[str, Any]:
    graph = get_automation_architect_graph()
    out = await graph.ainvoke({
        "mode": "clarify",
        "prompt": prompt,
        "answers": [a.model_dump() for a in (answers or [])],
        "provider": provider,
        "model": model or "",
        "catalog_actions": catalog_actions or list(CURATED_ACTIONS_BY_SLUG.values()),
        "connected_apps": connected_apps or [],
        "active_providers": list(active_providers or ()),
        "user_keys": dict(user_keys or {}),
    })
    return dict(out.get("clarify_result") or {})


async def run_plan_agent(
    *,
    prompt: str,
    answers: list[ClarificationAnswer] | None = None,
    provider: str = "google",
    model: str | None = None,
    timezone: str = "UTC",
    catalog_actions: list[dict[str, Any]] | None = None,
    connected_apps: list[str] | None = None,
    active_providers: set[str] | None = None,
    user_keys: dict[str, str] | None = None,
) -> dict[str, Any]:
    graph = get_automation_architect_graph()
    out = await graph.ainvoke({
        "mode": "plan",
        "prompt": prompt,
        "answers": [a.model_dump() for a in (answers or [])],
        "provider": provider,
        "model": model or "",
        "timezone": timezone or "UTC",
        "catalog_actions": catalog_actions or list(CURATED_ACTIONS_BY_SLUG.values()),
        "connected_apps": connected_apps or [],
        "active_providers": list(active_providers or ()),
        "user_keys": dict(user_keys or {}),
    })
    errs = out.get("catalog_validation_errors") or []
    if errs:
        raise CatalogActionValidationError("; ".join(errs))
    return dict(out.get("structured_plan") or {})
