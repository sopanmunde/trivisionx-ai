# Automation Studio Audit

Date: 2026-12-07
Scope: Existing TriVisionX Automation Studio (frontend + backend + LangGraph + Composio v3 prompt-to-automation upgrade).

## Audit summary

TriVisionX AI Automation Studio combines a dual-mode React Flow visual editor (`@xyflow/react`) and AI-guided architect with LangGraph orchestration and **Composio v3 multi-tenant OAuth connectors**. Users describe workflows in plain English -> a compiled LangGraph agent inspects the user's connected Composio catalog -> asks clarifying questions -> produces a strict JSON plan + 16-section engineering doc constrained strictly to catalog actions -> blocks generation server-side until approved -> compiles into validated `composio_action` / LangGraph DAG nodes -> executes with retries, dry-run simulation, SSE live telemetry, cron/webhook triggers, audit logging, and HITL pause/approval before destructive actions.

## Existing architecture (as-is)

### Frontend

- Route: `frontend/app/dashboard/(library)/workflows/page.tsx` renders `AutomationStudio`.
- Main orchestrator: `frontend/components/AutomationStudio.tsx` (mode switching, compile/save/run/validate/import-export/versioning, SSE connection, panel state).
- Canvas: `frontend/components/studio/WorkflowCanvas.tsx` (`@xyflow/react`) with drag/drop, connect validation, cycle guard, minimap, fit-view, tidy/undo/redo/quick-add.
- Node UI: `frontend/components/studio/StudioNode.tsx`, `node-meta.ts`, `node-icons.ts`, `PacketEdge.tsx`.
- Panels: `NodeCatalogPanel.tsx`, `NodeInspector.tsx`, `StudioCopilotPanel.tsx`, `ExecutionMonitorView.tsx`, `ApprovalsInbox.tsx`, `AiWorkflowWizard.tsx`, `DocumentationEditor.tsx`, `ModeSelectionView.tsx`.
- API clients: `frontend/lib/workflow-studio-api.ts`, `frontend/lib/workflow-stream.ts`, `frontend/lib/workflow-events.ts`; Composio OAuth & Test Runner dialog in `ComposioConnectionsDialog.tsx`.
- Separate simulated page: `frontend/app/dashboard/(library)/agent-flow/page.tsx` + `frontend/components/agent-graph-visualizer.tsx` (static local simulation, not backend runtime).

### Backend

- Routes: `backend/src/api/routes/workflow_routes.py` (`/catalog`, `/compile`, `/validate`, CRUD, run/execute, stream, logs, versions, approvals, webhook hook/rotate, AI clarify/plan/docs/approve/reject/generate/copilot, and `/composio/{status,connections,connect,catalog,execute}`).
- Schema/contracts: `backend/src/schemas/workflow.py` (`StructuredAutomationPlan`, `ComposioConnectRequest`, `ComposioActionExecuteRequest`, etc.).
- Services: `composio_service.py` (Composio v3 connected accounts, action catalog, MCP descriptor export, tool runner), `workflow_compiler.py` (`composio_action` + `compile_structured_plan_to_dag`), `workflow_planner.py`, `workflow_validation.py`, `dag_executor.py`, `workflow_scheduler.py`, `workflow_events.py`, `webhook_security.py`, `expression_resolver.py`, `third_party_integrations.py`.
- Persistence: `composio_repository.py` (`composio_connections`), `workflow_repository.py`, `workflow_execution_repository.py`, `audit_log_repository.py`.
- LangGraph: `backend/src/agents/langgraph/graphs/automation_architect_graph.py` (`inspect_catalog -> clarify | plan -> validate_catalog`) plus `graphs/*` & `nodes/*`.
- Wiring: `backend/src/main.py` includes workflow router and starts/stops workflow/event schedulers.

## Feature classification

| Area | Status | Evidence | Notes |
|---|---|---|---|
| Automation Studio route/shell | Fully implemented | `frontend/app/dashboard/(library)/workflows/page.tsx`, `frontend/components/AutomationStudio.tsx` | Real dashboard route exists. |
| Visual canvas (drag/connect/zoom/minimap/undo/redo) | Fully implemented | `frontend/components/studio/WorkflowCanvas.tsx`, `@xyflow/react` in `frontend/package.json` | Solid base; needs design-spec alignment/polish. |
| Node catalog + node metadata/registry | Fully implemented | `backend/src/services/workflow_compiler.py`, `workflow_routes.py /catalog`, `studio/node-meta.ts`, `NodeCatalogPanel.tsx` | Frontend/backend node sets must stay in sync. |
| Node config inspector | Partially implemented | `studio/NodeInspector.tsx`, `node-meta.ts` schemas | Good config/data/history tabs; can improve required-field UX and governance clarity. |
| AI prompt compile (single prompt -> DAG) | Fully implemented | `workflow_compiler.py`, `workflow_routes.py /compile`, `AutomationStudio.tsx` | Includes BYOK context + prompt-injection checks. |
| Mode A AI guided flow (clarify/16-section doc/approve/generate) | Fully implemented | `workflow_planner.py`, `workflow_routes.py /ai/*`, `AiWorkflowWizard.tsx`, `DocumentationEditor.tsx` | Strong existing differentiator; keep approval gate. |
| AI copilot suggestions | Partially implemented | `workflow_planner.py analyze_canvas_with_copilot`, `workflow_routes.py /ai/copilot`, `StudioCopilotPanel.tsx` | Non-destructive patch suggestions exist; needs richer workflow context/UX. |
| Workflow validation | Fully implemented | `workflow_validation.py`, `/validate`, save/update enforcement | Structured issues; frontend surfaces some issues. |
| DAG execution engine | Fully implemented | `dag_executor.py`, `/run`, `/execute` | Supports branching/retries/dry-run/approval pause/snapshots/events. |
| SSE live monitoring | Fully implemented | `dag_executor.py` emit/subscribe, `/stream`, `workflow-stream.ts`, `ExecutionMonitorView.tsx` | Process-memory pubsub; not multi-instance durable. |
| Webhook trigger + signing/rotation | Fully implemented | `workflow_routes.py` hook/rotate, `webhook_security.py` | HMAC verification present. |
| Cron scheduling | Fully implemented | `workflow_scheduler.py`, `main.py` lifespan | Process-local APScheduler. |
| Event triggers dispatch | Partially implemented | `workflow_scheduler.py trigger_event_workflows` | Dispatch exists; producer wiring coverage needs confirmation. |
| HITL approvals | Fully implemented | approvals repo/routes/executor/UI | Backend-enforced decision flow exists. |
| Versioning/restore | Fully implemented | repo/routes/UI version dialog | Immutable snapshots saved/restorable. |
| Execution logs/history/snapshots | Fully implemented | repos/routes/monitor/inspector | Backend-sourced; replay is snapshot/log based. |
| Credentials/BYOK & Composio OAuth | Fully implemented | `composio_service.py`, `composio_repository.py`, `/workflows/composio/*`, `ComposioConnectionsDialog.tsx` | OAuth tokens stay encrypted inside Composio; strict per-user `connected_account_id` ownership checks; supports live action test runner & dry-run. |
| Auth/ownership | Fully implemented | `get_current_user` on workflow routes; user-scoped repos; `composio_entity_id` | Webhook endpoint uses signature auth; cross-tenant Composio execution blocked with 403/404. |
| Composio Pricing & ToS Check (2026) | Verified externally | Composio pricing & ToS docs (Hobby `$0`, Pro `$29/mo`, Enterprise custom) | Free Hobby tier caps at **100k tool calls/mo** (20k managed-OAuth calls/mo), 50k trigger events/mo, 2,000 RPM, up to 3 team members. Managed OAuth works for multi-tenant B2B apps using per-user `user_id` isolation; Pro/Enterprise recommended for scale/custom OAuth apps & commercial SLA under Composio Fair Usage Policy. |
| LangGraph real execution | Fully implemented | `dag_executor.py` uses `get_graph`; graph/node implementations in `agents/langgraph` | Real for AI nodes/scheduler fallback. |
| Agent-flow graph page | UI-only / simulated | `agent-flow/page.tsx`, `agent-graph-visualizer.tsx` | Static hardcoded simulation; not real runtime telemetry. |
| Import/export JSON | Partially implemented | `AutomationStudio.tsx` import/export handlers | UI exists; should be validated end-to-end. |
| Distributed SSE/queue/scheduler | Missing / needs improvement | in-memory buffers/subscribers + APScheduler process-local | Acceptable for single instance; scale limitation. |

## Key gaps to address in this pass

1. **Reference/design docs missing** for Automation Studio (research/design spec/plan/changelog/test report). 
2. **AI Copilot context awareness** needs explicit workflow/selected-node/validation/execution context and safer action framing.
3. **Design-spec alignment**: codify dimensions/spacing/states so future UI changes are consistent (without risky large visual rewrites).
4. **Agent-flow simulation ambiguity**: page is simulated; avoid claiming real observability (document clearly; small UX clarification if safe).
5. **API client consolidation**: `AutomationStudio.tsx` still mixes direct fetches and helpers (defer large refactor; document).
6. **Scale hardening**: in-memory SSE/scheduler limits (document; no new infra added).

## Compatibility/risk notes

- Do not replace React Flow, LangGraph, FastAPI routes, Mongo repos, or BYOK model.
- Keep workflow schema v2 backward-compatible.
- Avoid changing node execution semantics while polishing UX/docs.
- Any UI changes should preserve existing test ids/labels used by frontend tests where practical.

## Files inspected (primary)

- Frontend: `frontend/app/dashboard/(library)/workflows/page.tsx`, `frontend/components/AutomationStudio.tsx`, `frontend/components/studio/*`, `frontend/components/agent-graph-visualizer.tsx`, `frontend/lib/workflow-studio-api.ts`, `frontend/lib/workflow-stream.ts`, `frontend/lib/workflow-events.ts`, `frontend/package.json`.
- Backend: `backend/src/api/routes/workflow_routes.py`, `backend/src/schemas/workflow.py`, `backend/src/services/workflow_compiler.py`, `backend/src/services/workflow_planner.py`, `backend/src/services/workflow_validation.py`, `backend/src/services/dag_executor.py`, `backend/src/services/workflow_scheduler.py`, `backend/src/services/workflow_events.py`, `backend/src/services/webhook_security.py`, `backend/src/main.py`.
- Existing docs: `docs/AUTOMATION_STUDIO_AUDIT.md` (previous) was replaced by this updated audit.
