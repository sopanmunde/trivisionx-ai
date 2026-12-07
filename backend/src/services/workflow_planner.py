"""
src/services/workflow_planner.py — Mode A Guided Clarification, Planning & 16-Section Docs
===========================================================================================
Implements the staged Mode A pipeline:
  1. Contextual clarification question generation
  2. Structured automation plan + 16-section editable documentation
  3. Approval-gated compilation from approved documentation into allowlisted DAG nodes/edges
"""
import asyncio
import json
import re
from typing import Any

from core.logger import get_logger
from schemas.workflow import (
    ClarificationAnswer,
    ClarificationQuestion,
    ClarifyResponse,
    CopilotRequest,
    CopilotResponse,
    CopilotSuggestion,
    PlanResponse,
    WorkflowCompileResponse,
    WorkflowDocSections,
    WorkflowNode,
)
from services.composio_service import is_destructive_composio_action
from services.workflow_compiler import (
    CATALOG_BY_TYPE,
    compile_prompt_to_workflow,
    compile_structured_plan_to_dag,
)
from services.workflow_validation import validate_workflow_graph

logger = get_logger(__name__)

SENSITIVE_NODE_TYPES = frozenset({
    "gmail_send",
    "slack_webhook",
    "teams_webhook",
    "confluence_publish",
    "notion_create_page",
    "jira_create_issue",
    "http_request",
})


def is_sensitive_workflow_node(node_type: str, config: dict[str, Any] | None = None) -> bool:
    if node_type in SENSITIVE_NODE_TYPES:
        return True
    if node_type == "composio_action":
        action_slug = str((config or {}).get("action_slug") or "")
        return is_destructive_composio_action(action_slug)
    return False

DOC_SECTION_SPECS: tuple[tuple[str, int, str, str], ...] = (
    ("automation_overview", 1, "Automation Overview", "High-level purpose, business value, and operational scope."),
    ("objectives_and_use_cases", 2, "Objectives & Use Cases", "Measurable outcomes and target execution scenarios."),
    ("trigger_architecture", 3, "Trigger Architecture", "Schedule, webhook, event, or manual entry contract and cadence."),
    ("workflow_step_breakdown", 4, "Workflow Step Breakdown", "Ordered step-by-step DAG design anchored to allowlisted nodes."),
    ("data_flow_and_schemas", 5, "Data Flow & Schemas", "Payload structure, {{ $json }} / {{ $node }} bindings, and outputs."),
    ("ai_agents_and_prompt_design", 6, "AI Agents & Prompt Design", "Model provider routing, system instructions, and extraction guards."),
    ("conditional_and_branching_logic", 7, "Conditional & Branching Logic", "Deterministic true/false, switch cases, and fallback routing."),
    ("integrations_and_credentials", 8, "Integrations & Credentials", "Required Vault/Brain keys, connector endpoints, and scoping."),
    ("error_handling_and_retries", 9, "Error Handling & Retries", "Per-node retry backoff, failure isolation, and continue-on-fail rules."),
    ("human_in_the_loop_checkpoints", 10, "Human-in-the-Loop Checkpoints", "Pause gates requiring explicit operator approval before sensitive actions."),
    ("security_and_access_control", 11, "Security & Access Control", "JWT scoping, SSRF protection, HMAC signatures, and secret redaction."),
    ("rate_limits_and_quotas", 12, "Rate Limits & Quotas", "Throttling, payload limits, and LLM/API quota safeguards."),
    ("performance_and_latency", 13, "Performance & Latency", "Node timeouts, SLA expectations, and streaming telemetry overhead."),
    ("testing_and_validation_plan", 14, "Testing & Validation Plan", "Dry-run simulation, structural DAG checks, and regression coverage."),
    ("deployment_and_monitoring", 15, "Deployment & Monitoring", "Version snapshots, SSE monitoring, and failure alerting."),
    ("assumptions_and_limitations", 16, "Assumptions & Limitations", "Explicit constraints, external dependencies, and boundaries."),
)


def _extract_json_block(raw: str) -> dict[str, Any] | None:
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


def _detect_trigger_and_integrations(prompt: str) -> tuple[str, list[str]]:
    lower = prompt.lower()
    trigger = "manual"
    if any(w in lower for w in ("every ", "daily", "weekly", "hourly", "morning", "cron", "schedule")):
        trigger = "cron"
    elif any(w in lower for w in ("webhook", "github", "pr ", "pull request", "incoming")):
        trigger = "webhook"
    elif any(w in lower for w in ("upload", "document uploaded", "on file", "when a doc")):
        trigger = "event"

    detected: list[str] = []
    checks = (
        ("slack", ("slack", "channel")),
        ("teams", ("teams", "ms teams")),
        ("gmail", ("email", "gmail", "mail")),
        ("jira", ("jira", "ticket", "issue")),
        ("notion", ("notion", "workspace page")),
        ("confluence", ("confluence", "wiki")),
        ("github", ("github", "pull request", "commit", "repo")),
        ("http", ("webhook", "http", "api endpoint", "rest api")),
        ("rag", ("knowledge base", "document", "rag", "pdf", "pinecone")),
    )
    for key, keywords in checks:
        if any(kw in lower for kw in keywords):
            detected.append(key)
    return trigger, detected


def render_sections_markdown(
    title: str,
    summary: str,
    sections: dict[str, str],
) -> str:
    lines = [
        f"# {title}",
        "",
        f"> {summary}" if summary else "",
        "",
    ]
    for key, num, heading, _hint in DOC_SECTION_SPECS:
        body = (sections.get(key) or "").strip() or "_Pending author notes._"
        lines.append(f"## {num}. {heading}")
        lines.append(body)
        lines.append("")
    return "\n".join(lines).strip()


def _deterministic_clarifications(prompt: str) -> ClarifyResponse:
    lower = prompt.lower()
    trigger, detected = _detect_trigger_and_integrations(prompt)
    questions: list[ClarificationQuestion] = []

    if trigger == "manual":
        questions.append(
            ClarificationQuestion(
                id="trigger_mode",
                question="How should this automation be triggered?",
                why="Determines the entry trigger node and scheduler configuration.",
                default="Manual on-demand run",
                options=[
                    "Manual on-demand run",
                    "Daily weekdays at 09:00 UTC (Cron)",
                    "Signed incoming Webhook",
                    "When a document is uploaded",
                ],
                required=True,
            )
        )
    elif trigger == "cron" and not re.search(r"\b\d{1,2}\s*(am|pm|:\d{2})\b", lower):
        questions.append(
            ClarificationQuestion(
                id="schedule_cadence",
                question="What exact schedule and timezone should run the workflow?",
                why="Ensures accurate cron expression and timezone validation.",
                default="Weekdays at 09:00 UTC (0 9 * * 1-5)",
                options=[
                    "Weekdays at 09:00 UTC (0 9 * * 1-5)",
                    "Every day at 08:00 UTC (0 8 * * *)",
                    "Every Monday at 09:00 UTC (0 9 * * 1)",
                ],
                required=True,
            )
        )

    if any(k in detected for k in ("slack", "gmail", "jira", "notion", "confluence", "teams")):
        questions.append(
            ClarificationQuestion(
                id="delivery_target",
                question="Specify target destination (channel, email recipient, project key, or space)",
                why="Avoids hardcoded placeholder destinations during execution.",
                default="Use saved account integration defaults",
                options=[
                    "Use saved account integration defaults",
                    "#automation-alerts / default project",
                    "Prompt operator at runtime",
                ],
                required=False,
            )
        )
    else:
        questions.append(
            ClarificationQuestion(
                id="output_destination",
                question="Where should the final automation output be saved or delivered?",
                why="Selects the terminal action or storage node for your workflow.",
                default="Create a TriVisionX Task & Note",
                options=[
                    "Create a TriVisionX Task & Note",
                    "Send summary via Email (Gmail)",
                    "Post alert to Slack",
                    "Keep inside run logs only",
                ],
                required=True,
            )
        )

    questions.append(
        ClarificationQuestion(
            id="hitl_policy",
            question="Should outbound actions pause for Human-in-the-Loop approval before dispatching?",
            why="Protects production channels, emails, and external APIs from unreviewed sends.",
            default="Yes — require approval before sensitive external actions",
            options=[
                "Yes — require approval before sensitive external actions",
                "Run autonomously without pause once tested",
            ],
            required=True,
        )
    )

    questions.append(
        ClarificationQuestion(
            id="failure_behavior",
            question="How should the workflow handle transient node failures or API timeouts?",
            why="Configures per-node retry policy and branch fallback behavior.",
            default="Retry transient errors up to 2 times, then stop cleanly",
            options=[
                "Retry transient errors up to 2 times, then stop cleanly",
                "Retry twice and continue remaining branches",
                "Fail fast without retries",
            ],
            required=False,
        )
    )

    return ClarifyResponse(
        needs_clarification=len(questions) > 0,
        summary=(
            f"Detected {trigger} workflow pattern"
            + (f" touching {', '.join(detected)}" if detected else "")
            + ". Confirm key operational choices before generating your blueprint."
        ),
        questions=questions,
        detected_integrations=detected,
        suggested_trigger=trigger,
    )


async def analyze_clarifications(
    *,
    prompt: str,
    provider: str = "google",
    model: str | None = None,
    user_keys: dict[str, str] | None = None,
    active_providers: set[str] | None = None,
    answers: list[ClarificationAnswer] | None = None,
    catalog_actions: list[dict[str, Any]] | None = None,
    connected_apps: list[str] | None = None,
) -> ClarifyResponse:
    from agents.langgraph.graphs.automation_architect_graph import run_clarify_agent

    result = await run_clarify_agent(
        prompt=prompt,
        provider=provider,
        model=model,
        answers=answers,
        catalog_actions=catalog_actions,
        connected_apps=connected_apps,
        active_providers=active_providers,
        user_keys=user_keys,
    )
    return ClarifyResponse(**result)


def _build_deterministic_sections(
    *,
    prompt: str,
    compiled_draft: dict[str, Any],
    answers: list[ClarificationAnswer],
    user_integrations: dict[str, Any],
    timezone: str,
) -> tuple[WorkflowDocSections, list[dict[str, Any]]]:
    nodes = compiled_draft.get("nodes") or []
    edges = compiled_draft.get("edges") or []
    trigger_type = str(compiled_draft.get("trigger_type") or "manual")
    cron_expr = str(compiled_draft.get("cron_expression") or "0 9 * * 1-5")
    title = str(compiled_draft.get("title") or "Autonomous AI Workflow")

    answer_map = {a.question_id: a.answer for a in answers if a.answer.strip()}
    answer_lines = "\n".join(
        f"- **{a.question or a.question_id}**: {a.answer}" for a in answers if a.answer.strip()
    )

    estimated_steps: list[dict[str, Any]] = []
    step_lines: list[str] = []
    sensitive_found: list[str] = []
    ai_nodes: list[str] = []
    logic_nodes: list[str] = []
    integration_nodes: list[str] = []

    for idx, n in enumerate(nodes, 1):
        ntype = str(n.get("type") or "")
        label = str(n.get("label") or ntype)
        cat = str(n.get("category") or "ai")
        desc = str(n.get("description") or "")
        is_sensitive = ntype in SENSITIVE_NODE_TYPES
        if is_sensitive:
            sensitive_found.append(f"{label} (`{ntype}`)")
        if cat == "ai":
            ai_nodes.append(f"{label} (`{ntype}`)")
        elif cat == "logic":
            logic_nodes.append(f"{label} (`{ntype}`)")
        elif cat == "integration":
            integration_nodes.append(f"{label} (`{ntype}`)")

        estimated_steps.append({
            "step": idx,
            "node_id": n.get("id", f"n{idx}"),
            "type": ntype,
            "label": label,
            "category": cat,
            "requires_approval": is_sensitive,
        })
        step_lines.append(f"{idx}. **{label}** (`{ntype}` — {cat}): {desc}")

    hitl_pref = answer_map.get("hitl_policy", "Require approval before sensitive external actions")
    failure_pref = answer_map.get("failure_behavior", "Retry transient failures up to 2 times with exponential backoff")

    configured_keys = [
        k for k, v in (user_integrations or {}).items()
        if isinstance(v, dict) and (v.get("enabled") or v.get("webhookUrl") or v.get("apiKey") or v.get("apiToken"))
    ]

    sec = WorkflowDocSections(
        automation_overview=(
            f"**{title}** automates the following request:\n\n> {prompt}\n\n"
            + (f"### Clarified Operator Inputs\n{answer_lines}" if answer_lines else "All steps map exclusively to validated TriVisionX runtime nodes.")
        ),
        objectives_and_use_cases=(
            "- Replace repetitive manual execution with an auditable, repeatable DAG.\n"
            "- Enforce structural validation, SSRF safety, and human review gates before side effects.\n"
            "- Stream per-node execution telemetry (`node_started`, `node_completed`, `node_failed`) for observability."
        ),
        trigger_architecture=(
            f"- **Trigger Mode**: `{trigger_type}`\n"
            + (f"- **Cron Schedule**: `{cron_expr}` (`{timezone}`)\n" if trigger_type == "cron" else "")
            + "- **Signature Verification**: Incoming webhooks require non-empty HMAC-SHA256 `X-TrivisionX-Signature` headers."
        ),
        workflow_step_breakdown="\n".join(step_lines) or "1. Trigger -> 2. AI Processing -> 3. Output Action",
        data_flow_and_schemas=(
            f"- **Graph Edges**: {len(edges)} validated connections routing `$json` payloads between consecutive nodes.\n"
            "- Upstream outputs are addressable downstream via `{{ $json.<field> }}` and `{{ $node[\"<id>\"].json.<field> }}`.\n"
            "- Every executed node persists structured `input_json` and `output_json` snapshots."
        ),
        ai_agents_and_prompt_design=(
            ("Configured AI nodes:\n- " + "\n- ".join(ai_nodes) if ai_nodes else "No autonomous AI agent nodes required for this DAG.")
            + "\n\nAI extraction outputs structured fields (`priority`, `category`, `summary`, `title`) and respects bound user memory isolation."
        ),
        conditional_and_branching_logic=(
            ("Branching & logic nodes:\n- " + "\n- ".join(logic_nodes) if logic_nodes else "Linear execution path without conditional splits.")
            + "\n\nInactive branches are explicitly marked `skipped` in execution snapshots so downstream merges remain deterministic."
        ),
        integrations_and_credentials=(
            ("Delivery/integration nodes:\n- " + "\n- ".join(integration_nodes) if integration_nodes else "Internal workspace operations only (Tasks / Notes / Logs).")
            + f"\n- Active account integrations detected: {', '.join(configured_keys) if configured_keys else 'None configured yet (dry-run safe)'}."
            "\n- Secrets stay inside Fernet-encrypted Brain/Integration vaults and are resolved only inside backend workers."
        ),
        error_handling_and_retries=(
            f"- **Policy**: {failure_pref}.\n"
            "- Node failures raise explicit errors (including non-2xx HTTP responses and failed dispatches) rather than masking errors.\n"
            "- Cyclic graphs, missing triggers, or invalid node configs are rejected before execution begins."
        ),
        human_in_the_loop_checkpoints=(
            f"- **Operator Preference**: {hitl_pref}\n"
            + (
                "- **Checkpointed Sensitive Nodes**: " + ", ".join(sensitive_found)
                if sensitive_found
                else "- No high-risk external side-effect nodes identified in this graph."
            )
            + "\n- Execution pauses cleanly at checkpointed nodes until an authorized user approves or rejects."
        ),
        security_and_access_control=(
            "- Ownership scoping enforced via JWT `user_id` on workflows, versions, documents, runs, and approvals.\n"
            "- All HTTP requests and web fetches enforce `validate_public_url` SSRF checks with manual redirect validation.\n"
            "- Python transforms pass `$json` out-of-band without AST string interpolation and block unsafe modules/introspection."
        ),
        rate_limits_and_quotas=(
            "- API routes apply SlowAPI rate limiting (`RATE_LIMIT_DEFAULT`).\n"
            "- Node payloads, regex patterns, and Python code sizes are capped to prevent DoS/ReDoS exhaustion."
        ),
        performance_and_latency=(
            "- Nodes respect bounded per-node execution timeouts (`timeout_seconds`).\n"
            "- Real-time SSE events run with proxy buffering disabled (`X-Accel-Buffering: no`) and compression excluded."
        ),
        testing_and_validation_plan=(
            "- **Pre-compile & Save Gate**: `validate_workflow_graph()` checks triggers, DAG acyclicity, handle names, cron/TZ, and required fields.\n"
            "- **Dry-Run Verification**: Run `Simulate` / `dry_run=true` before activating production triggers."
        ),
        deployment_and_monitoring=(
            "- Every approved document links via `current_doc_id` / `approved_doc_id` to immutable `workflow_versions` snapshots.\n"
            "- Execution status transitions, durations, and per-node snapshots are persisted and inspectable in the Execution Monitor."
        ),
        assumptions_and_limitations=(
            "- External connectors (Slack, Jira, Notion, Confluence, Email) require active credentials in Integrations before live dispatch.\n"
            "- Downstream edits to approved architecture documentation invalidate approval and require explicit re-approval before DAG regeneration."
        ),
    )
    return sec, estimated_steps


async def generate_structured_plan_and_docs(
    *,
    prompt: str,
    answers: list[ClarificationAnswer],
    provider: str = "google",
    model: str | None = None,
    timezone: str = "UTC",
    user_integrations: dict[str, Any] | None = None,
    active_providers: set[str] | None = None,
    user_keys: dict[str, str] | None = None,
    catalog_actions: list[dict[str, Any]] | None = None,
    connected_apps: list[str] | None = None,
) -> dict[str, Any]:
    """Builds the catalog-validated LangGraph structured plan + 16-section documentation object."""
    from agents.langgraph.graphs.automation_architect_graph import run_plan_agent

    enriched_prompt = prompt
    if answers:
        ans_txt = "; ".join(f"{a.question_id}: {a.answer}" for a in answers if a.answer.strip())
        if ans_txt:
            enriched_prompt = f"{prompt}\n\nClarifications: {ans_txt}"

    structured_plan = await run_plan_agent(
        prompt=prompt,
        answers=answers,
        provider=provider,
        model=model,
        timezone=timezone or "UTC",
        catalog_actions=catalog_actions,
        connected_apps=connected_apps,
        active_providers=active_providers,
        user_keys=user_keys,
    )

    compiled_draft = compile_structured_plan_to_dag(
        structured_plan=structured_plan,
        prompt=enriched_prompt,
        provider=provider,
        user_integrations=user_integrations or {},
        active_providers=active_providers,
    ).model_dump()

    sections, estimated_steps = _build_deterministic_sections(
        prompt=prompt,
        compiled_draft=compiled_draft,
        answers=answers,
        user_integrations=user_integrations or {},
        timezone=timezone or "UTC",
    )

    title = str(compiled_draft.get("title") or "Autonomous AI Workflow")[:140]
    summary = str(compiled_draft.get("description") or f"Structured plan for: {prompt[:160]}")
    trigger_type = str(compiled_draft.get("trigger_type") or "manual")
    cron_expression = str(compiled_draft.get("cron_expression") or "0 9 * * 1-5")

    if active_providers and provider in active_providers:
        try:
            from langchain_core.messages import HumanMessage, SystemMessage

            from core.llm_factory import current_user_keys, get_llm

            tok = current_user_keys.set(user_keys or {})
            try:
                llm = get_llm(
                    provider=provider,
                    model_name=model or "",
                    temperature=0.15,
                    streaming=False,
                )
                keys_list = ", ".join(k for k, *_ in DOC_SECTION_SPECS)
                sys_msg = (
                    "Refine the workflow architecture plan title, 1-sentence summary, and any section overrides.\n"
                    f"Valid section keys ONLY: {keys_list}.\n"
                    'Return STRICT JSON: {"title": "...", "summary": "...", "sections": {"automation_overview": "..."}}'
                )
                ai_msg = await asyncio.wait_for(
                    llm.ainvoke([
                        SystemMessage(content=sys_msg),
                        HumanMessage(content=f"Goal: {enriched_prompt}\nSteps: {json.dumps(estimated_steps)}"),
                    ]),
                    timeout=10.0,
                )
                raw = ai_msg.content if isinstance(ai_msg.content, str) else str(ai_msg.content)
                parsed = _extract_json_block(raw)
                if parsed:
                    if isinstance(parsed.get("title"), str) and parsed["title"].strip():
                        title = parsed["title"].strip()[:140]
                    if isinstance(parsed.get("summary"), str) and parsed["summary"].strip():
                        summary = parsed["summary"].strip()[:600]
                    if isinstance(parsed.get("sections"), dict):
                        sec_dict = sections.model_dump()
                        for k, v in parsed["sections"].items():
                            if k in sec_dict and isinstance(v, str) and v.strip():
                                sec_dict[k] = v.strip()
                        sections = WorkflowDocSections(**sec_dict)
            finally:
                current_user_keys.reset(tok)
        except Exception as exc:
            logger.info(f"[WorkflowPlanner] Deterministic 16-section doc fallback ({exc})")

    sec_dump = sections.model_dump()
    markdown = render_sections_markdown(title, summary, sec_dump)

    return {
        "title": title,
        "summary": summary,
        "trigger_type": trigger_type,
        "cron_expression": cron_expression,
        "timezone": timezone or "UTC",
        "estimated_steps": estimated_steps,
        "structured_plan": structured_plan,
        "sections": sec_dump,
        "markdown": markdown,
        "clarifications": [a.model_dump() for a in answers],
        "prompt": prompt,
    }


def plan_response_from_doc(doc: dict[str, Any]) -> PlanResponse:
    plan = doc.get("plan") or {}
    raw_sections = doc.get("sections") or {}
    sections = WorkflowDocSections(**{
        k: str(raw_sections.get(k) or "")
        for k in WorkflowDocSections.model_fields
    })
    title = str(doc.get("title") or plan.get("title") or "Untitled Workflow Specification")
    summary = str(doc.get("summary") or plan.get("summary") or "")
    markdown = str(doc.get("markdown") or render_sections_markdown(title, summary, sections.model_dump()))
    raw_status = str(doc.get("status") or "draft")
    approval_status = "approved" if raw_status == "approved" else ("rejected" if raw_status == "rejected" else "pending")
    return PlanResponse(
        doc_id=str(doc.get("id") or doc.get("_id") or ""),
        workflow_id=doc.get("workflow_id"),
        doc_version=int(doc.get("doc_version") or 1),
        status=raw_status,  # type: ignore[arg-type]
        approval_status=approval_status,  # type: ignore[arg-type]
        title=title,
        summary=summary,
        trigger_type=str(plan.get("trigger_type") or "manual"),
        cron_expression=str(plan.get("cron_expression") or "0 9 * * 1-5"),
        timezone=str(plan.get("timezone") or "UTC"),
        estimated_steps=list(plan.get("estimated_steps") or []),
        structured_plan=plan.get("structured_plan"),
        sections=sections,
        markdown=markdown,
        approved_at=doc.get("approved_at"),
    )


async def compile_approved_doc_to_dag(
    *,
    doc: dict[str, Any],
    provider: str = "google",
    model: str | None = None,
    user_integrations: dict[str, Any] | None = None,
    active_providers: set[str] | None = None,
    user_keys: dict[str, str] | None = None,
    catalog_actions: list[dict[str, Any]] | None = None,
) -> tuple[WorkflowCompileResponse, list[dict[str, Any]]]:
    """Compiles an explicitly approved Mode A documentation record into a validated DAG."""
    if doc.get("status") != "approved":
        raise ValueError("Architecture documentation must be explicitly approved before DAG generation.")

    plan = doc.get("plan") or {}
    sections = doc.get("sections") or {}
    title = str(doc.get("title") or plan.get("title") or "Autonomous AI Workflow")
    orig_prompt = str(doc.get("prompt") or plan.get("summary") or title)

    structured_plan = plan.get("structured_plan")
    if isinstance(structured_plan, dict) and structured_plan.get("steps"):
        from agents.langgraph.graphs.automation_architect_graph import (
            validate_structured_plan_against_catalog,
        )

        validated_plan = validate_structured_plan_against_catalog(
            structured_plan,
            catalog_actions,
        )
        compiled = compile_structured_plan_to_dag(
            structured_plan=validated_plan.model_dump(),
            prompt=orig_prompt,
            provider=provider,
            user_integrations=user_integrations or {},
            active_providers=active_providers or set(),
        )
    else:
        synthesis_prompt = (
            f"{orig_prompt}\n\n"
            f"Approved Title: {title}\n"
            f"Trigger: {sections.get('trigger_architecture') or plan.get('trigger_type', 'manual')}\n"
            f"Steps:\n{sections.get('workflow_step_breakdown') or ''}\n"
            f"Integrations:\n{sections.get('integrations_and_credentials') or ''}"
        )[:3800]

        use_llm = bool(active_providers and provider in active_providers)
        compiled = await compile_prompt_to_workflow(
            prompt=synthesis_prompt,
            provider=provider,
            model=model,
            user_integrations=user_integrations or {},
            active_providers=(active_providers if use_llm else set()),
            user_keys=(user_keys if use_llm else {}),
        )

    compiled.title = title[:140]
    compiled.prompt_source = orig_prompt
    compiled.timezone = str(plan.get("timezone") or compiled.timezone or "UTC")

    hitl_text = str(sections.get("human_in_the_loop_checkpoints") or "").lower()
    require_hitl = "without pause" not in hitl_text

    updated_nodes: list[WorkflowNode] = []
    for node in compiled.nodes:
        if node.type in CATALOG_BY_TYPE:
            if (require_hitl and is_sensitive_workflow_node(node.type, node.config)) or is_destructive_composio_action(
                str(node.config.get("action_slug") or "")
            ):
                node.requires_approval = True
            updated_nodes.append(node)
    compiled.nodes = updated_nodes

    issues = validate_workflow_graph(
        [n.model_dump() for n in compiled.nodes],
        [e.model_dump() for e in compiled.edges],
        require_trigger=True,
        timezone=compiled.timezone,
    )
    if issues:
        compiled.compiler_errors.extend(i["message"] for i in issues)

    return compiled, issues


async def analyze_canvas_with_copilot(
    *,
    req: CopilotRequest,
    active_providers: set[str] | None = None,
    user_keys: dict[str, str] | None = None,
) -> CopilotResponse:
    """
    Non-destructive Manual Builder AI Copilot & Optimizer.
    Inspects the current DAG structure, highlights warnings, answers questions,
    and emits structured diff patches without mutating saved state.
    """
    nodes = [n for n in req.nodes if isinstance(n, dict)]
    edges = [e for e in req.edges if isinstance(e, dict)]

    graph_issues = validate_workflow_graph(nodes, edges, require_trigger=True)
    warnings = [str(i.get("message") or "") for i in graph_issues if i.get("message")]

    suggestions: list[CopilotSuggestion] = []
    node_ids = {str(n.get("id") or "") for n in nodes}
    has_trigger = any(str(n.get("category") or "") == "trigger" for n in nodes)

    if not has_trigger:
        new_id = "trig_manual_suggested"
        while new_id in node_ids:
            new_id += "_1"
        suggestions.append(
            CopilotSuggestion(
                id="add_trigger",
                title="Add Manual Entry Trigger",
                rationale="Every runnable workflow needs a trigger node at the start of the DAG.",
                risk_level="low",
                patch={
                    "add_nodes": [
                        {
                            "id": new_id,
                            "type": "manual_trigger",
                            "label": "Manual Trigger",
                            "category": "trigger",
                            "position": {"x": 80, "y": 160},
                            "config": {},
                        }
                    ],
                },
            )
        )

    # Check AI Agents missing a Chat model* sub-port connection
    model_targets = {
        str(e.get("target") or "")
        for e in edges
        if str(e.get("target_handle") or "") == "model"
    }
    for n in nodes:
        nid = str(n.get("id") or "")
        ntype = str(n.get("type") or "")
        if ntype.startswith("ai_agent_") and nid and nid not in model_targets:
            pos = n.get("position") if isinstance(n.get("position"), dict) else {"x": 320, "y": 160}
            pod_id = f"llm_{nid}"
            while pod_id in node_ids:
                pod_id += "_m"
            model_type = f"llm_model_{req.provider if req.provider in ('google', 'anthropic', 'openai', 'groq', 'ollama') else 'google'}"
            suggestions.append(
                CopilotSuggestion(
                    id=f"attach_model_{nid}",
                    title=f"Attach Chat Model pod to {n.get('label') or nid}",
                    rationale="Connecting a dedicated LLM sub-pod keeps model routing explicit and inspectable.",
                    risk_level="low",
                    patch={
                        "add_nodes": [
                            {
                                "id": pod_id,
                                "type": model_type,
                                "label": "Chat Model",
                                "category": "ai",
                                "position": {"x": int(pos.get("x", 320)) + 40, "y": int(pos.get("y", 160)) + 195},
                                "config": {"provider": req.provider or "google", "temperature": 0.2},
                            }
                        ],
                        "add_edges": [
                            {
                                "id": f"e_{pod_id}_{nid}",
                                "source": pod_id,
                                "target": nid,
                                "source_handle": "default",
                                "target_handle": "model",
                            }
                        ],
                    },
                )
            )

    # Sensitive nodes without HITL approval or retries
    update_patches: list[dict[str, Any]] = []
    for n in nodes:
        nid = str(n.get("id") or "")
        ntype = str(n.get("type") or "")
        patch: dict[str, Any] = {"id": nid}
        changed = False
        is_sens = is_sensitive_workflow_node(ntype, n.get("config") if isinstance(n.get("config"), dict) else None)
        if is_sens and not n.get("requires_approval"):
            patch["requires_approval"] = True
            changed = True
        if is_sens and int(n.get("retry_count") or 0) == 0:
            patch["retry_count"] = 2
            changed = True
        if changed and nid:
            update_patches.append(patch)

    if update_patches:
        suggestions.append(
            CopilotSuggestion(
                id="harden_sensitive_nodes",
                title=f"Enable HITL approval & 2x retries on {len(update_patches)} external node(s)",
                rationale="Protects external deliveries against accidental triggers and transient API failures.",
                risk_level="medium",
                patch={"update_nodes": update_patches},
            )
        )

    node_labels = [str(n.get("label") or n.get("type") or n.get("id") or "node") for n in nodes[:12]]
    trigger_labels = [str(n.get("label") or n.get("type")) for n in nodes if str(n.get("category")) == "trigger"]
    sensitive = [str(n.get("label") or n.get("type")) for n in nodes if str(n.get("type")) in SENSITIVE_NODE_TYPES]
    missing_creds = [str(n.get("label") or n.get("type")) for n in nodes if str(n.get("type")) in SENSITIVE_NODE_TYPES and not n.get("credential_ref")]

    q = (req.question or "").lower()
    selected_label = None
    for line in (req.question or "").splitlines():
        if line.lower().startswith("- selected node:"):
            selected_label = line.split(":", 1)[1].strip()
            break
    selected_node = None
    if selected_label and selected_label != "none":
        sel_name = selected_label.split(" (", 1)[0].strip().lower()
        selected_node = next((n for n in nodes if str(n.get("label") or "").strip().lower() == sel_name), None)

    def _deterministic_explanation() -> str:
        base = (
            f"Workflow '{req.workflow_title or 'Untitled Canvas'}': {len(nodes)} nodes, {len(edges)} edges. "
            f"Triggers: {', '.join(trigger_labels) if trigger_labels else 'none'}. "
            f"Path sample: {' -> '.join(node_labels) if node_labels else 'empty canvas'}."
        )
        if "security" in q:
            risks = []
            if missing_creds:
                risks.append(f"credential refs missing on: {', '.join(missing_creds[:4])}")
            if any(str(n.get("type")) == "http_request" for n in nodes):
                risks.append("HTTP nodes must use public HTTPS URLs only (SSRF-validated server-side)")
            if sensitive:
                risks.append(f"sensitive actions present: {', '.join(sensitive[:4])}; keep HITL approval enabled")
            risks.append("never place secrets in prompts/node config; use vault/credential refs")
            return base + " Security review: " + ("; ".join(risks) + ".")
        if "debug" in q or "validation" in q:
            if warnings:
                return base + " Debug: " + " | ".join(warnings[:5]) + ". Apply the smallest suggested patch first, then re-validate."
            return base + " Debug: no structural validation issues detected. Check execution monitor node snapshots/logs for runtime failures."
        if "explain the selected node" in q or ("selected node" in q and selected_node):
            if not selected_node:
                return base + " Select a node to get a node-specific explanation."
            ntype = str(selected_node.get("type") or "unknown")
            cat = str(selected_node.get("category") or "unknown")
            cfg = selected_node.get("config") if isinstance(selected_node.get("config"), dict) else {}
            req_cfg = CATALOG_BY_TYPE.get(ntype).required_config if CATALOG_BY_TYPE.get(ntype) else []
            missing = [k for k in (req_cfg or []) if not str(cfg.get(k) or "").strip()] if isinstance(cfg, dict) else []
            return (
                f"Selected node '{selected_node.get('label') or ntype}' ({ntype}, {cat}). "
                f"Config keys: {', '.join(list(cfg.keys())[:8]) if cfg else 'none'}. "
                f"Required missing: {', '.join(missing) if missing else 'none'}. "
                f"Common issues: missing required config, invalid credentials, upstream expression/data mismatch."
            )
        if "explain this workflow" in q or req.mode == "assist":
            return base + (" Validation issues: " + " | ".join(warnings[:3]) if warnings else " No structural validation issues detected.")
        return base + (f" Prepared {len(suggestions)} safe suggestion(s)." if suggestions else " No patch suggestions needed.")

    explanation = _deterministic_explanation()
    if active_providers and req.provider in active_providers and req.question.strip():
        try:
            from langchain_core.messages import HumanMessage, SystemMessage

            from core.llm_factory import current_user_keys, get_llm

            graph_summary = {
                "title": req.workflow_title,
                "node_count": len(nodes),
                "edge_count": len(edges),
                "triggers": trigger_labels[:5],
                "nodes": [{"id": n.get("id"), "type": n.get("type"), "label": n.get("label"), "category": n.get("category")} for n in nodes[:30]],
                "warnings": warnings[:10],
                "suggestion_ids": [s.id for s in suggestions[:10]],
            }
            tok = current_user_keys.set(user_keys or {})
            try:
                llm = get_llm(provider=req.provider, temperature=0.2, streaming=False)
                ai_msg = await asyncio.wait_for(
                    llm.ainvoke([
                        SystemMessage(
                            content=(
                                "You are TriVisionX Studio Copilot. Use the provided workflow context and graph summary. "
                                "Be concrete and safe: never invent node types, never expose secrets, never claim actions were executed. "
                                "If proposing changes, describe reviewable suggestions only."
                            )
                        ),
                        HumanMessage(content=f"Question/context:\n{req.question}\n\nGraph summary:\n{json.dumps(graph_summary)}"),
                    ]),
                    timeout=10.0,
                )
                txt = ai_msg.content if isinstance(ai_msg.content, str) else str(ai_msg.content)
                if txt.strip():
                    explanation = txt.strip()[:1400]
            finally:
                current_user_keys.reset(tok)
        except Exception as exc:
            logger.info(f"[WorkflowCopilot] Deterministic guidance fallback ({exc})")

    return CopilotResponse(
        mode=req.mode,
        explanation=explanation,
        warnings=warnings,
        suggestions=suggestions,
    )
