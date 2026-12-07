# API Reference — TriVisionX AI Platform

> **Local Base URL:** `http://localhost:8000`
> **Auth Header:** `Authorization: Bearer <jwt_token>`
> **Interactive OpenAPI Docs:** `http://localhost:8000/docs` · **ReDoc:** `http://localhost:8000/redoc`

---

## 1. Authentication & OAuth2

- `POST /api/auth/register` — Register a new user account (`email`, `username`, `first_name`, `last_name`, `password`). Returns `201 Created`.
- `POST /api/auth/login` — Authenticate with credentials and receive `{ "access_token", "token_type": "bearer" }`.
- `GET /api/auth/me` · `PUT /api/auth/me` · `DELETE /api/auth/me` — Fetch, update, or delete the authenticated user profile.
- `GET /api/auth/google/login` · `POST /api/auth/google/callback` — Google OAuth2 authorization initiation & token callback.
- `GET /api/auth/github/login` · `POST /api/auth/github/callback` — GitHub OAuth2 authorization initiation & token callback.

---

## 2. Multi-Agent Chat & Conversations

### `POST /api/chat` (SSE Streaming)
Streams LangGraph supervisor routing, intermediate stage events, citation packets, and response tokens over `text/event-stream`. **Requires auth.**

### Conversation History (`/api/conversations`)
- `GET /api/conversations/` — List conversations for current user.
- `POST /api/conversations/` — Create a new conversation session.
- `GET /api/conversations/{conversation_id}/messages` — Retrieve message history with sources and agent metadata.
- `DELETE /api/conversations/{conversation_id}` — Delete a conversation and its messages.

---

## 3. Intelligent Automation Studio & Workflows (`/api/workflows`)

- `GET /api/workflows/catalog` — Returns canonical studio node definitions (`nodes`) and blueprint workflow presets (`blueprints`).
- **Mode A Guided Planning & 16-Section Approval Gate**:
  - `POST /api/workflows/ai/clarify` — Analyze natural-language automation prompt and return structured clarifying questions.
  - `POST /api/workflows/ai/plan` — Generate structured execution plan and 16-section editable draft documentation in `workflow_documents`.
  - `GET /api/workflows/ai/docs/{doc_id}` · `PUT /api/workflows/ai/docs/{doc_id}` — Fetch or update 16-section documentation (edits reset prior approval).
  - `POST /api/workflows/ai/docs/{doc_id}/approve` — Explicitly approve architecture documentation before compilation.
  - `POST /api/workflows/ai/generate` — Compile an approved `doc_id` (enforces `409` if unapproved) into a validated DAG.
- **Mode B Builder & Non-Destructive Copilot**:
  - `POST /api/workflows/ai/copilot` — Non-destructive graph guidance and reviewable diff optimization suggestions.
  - `POST /api/workflows/compile` · `POST /api/workflows/validate` — Compile prompt (optionally gated by `approved_doc_id`) or validate DAG structure/cron/handles.
  - `GET /api/workflows` · `POST /api/workflows` — List or create v2 workflows (`WorkflowCreatePayload` with auto-saved initial `workflow_versions` snapshot).
  - `GET /api/workflows/{workflow_id}` · `PUT /api/workflows/{workflow_id}` · `POST /api/workflows/{workflow_id}/duplicate` · `DELETE /api/workflows/{workflow_id}` — Manage workflows (allowlisted `WorkflowUpdatePayload`, auto-versioning, cascade deletion).
  - `GET /api/workflows/{workflow_id}/versions` · `POST /api/workflows/{workflow_id}/versions/{version}/restore` — Browse or restore immutable version snapshots.
- **Durable Executions, HITL Approvals, Streaming & Webhooks**:
  - `POST /api/workflows/{workflow_id}/run` · `POST /api/workflows/{workflow_id}/execute` — Run live or `dry_run=true` with optional `idempotency_key`.
  - `GET /api/workflows/executions` · `GET /api/workflows/executions/{execution_id}` · `POST /api/workflows/executions/{execution_id}/cancel` — List, inspect checkpoints/snapshots, or cancel runs.
  - `GET /api/workflows/approvals` · `POST /api/workflows/approvals/{approval_id}/decide` — Inspect pending HITL checkpoints and `approved`/`rejected` resume decisions.
  - `GET /api/workflows/{workflow_id}/stream` — Server-Sent Events stream (`?run_id=` replay supported) emitting `node_started`, `node_completed`, `approval_required`, `run_paused_approval`, `run_completed`, and `run_failed`.
  - `GET /api/workflows/{workflow_id}/logs` — Retrieve legacy workflow run logs.
  - `POST /api/workflows/hooks/{webhook_token}` · `POST /api/workflows/{workflow_id}/webhook/rotate` — Trigger webhook flows (strict non-empty HMAC-SHA256 + optional timestamp anti-replay) or rotate signing secret.

---

## 4. Multimodal RAG Documents (`/api/documents`)

- `POST /api/documents/upload` — Upload and index documents (PDF w/ Vision OCR fallback, DOCX, ODT, RTF, XLSX/CSV, PPTX, HTML, Markdown, code, images).
- `POST /api/documents/upload/stream` — Streaming ingestion progress frames for large documents.
- `GET /api/documents` — List indexed documents and metadata for the authenticated user.
- `GET /api/documents/{document_id}/download` — Download stored file content.
- `DELETE /api/documents/{document_id}` — Remove document metadata and delete corresponding Pinecone vectors.

---

## 5. Brain Key Vault, Benchmarks & Memory Timeline (`/api/brain`)

- `GET /api/brain/providers` · `PUT /api/brain/providers/{provider_id}` — Read or update cloud/local LLM provider presets and defaults.
- `POST /api/brain/providers/{provider_id}/ping` · `POST /api/brain/providers/{provider_id}/benchmark` — Verify connectivity and measure response readiness across configured providers.
- `GET /api/brain/keys` · `POST /api/brain/keys` · `PUT /api/brain/keys/{key_id}` · `DELETE /api/brain/keys/{key_id}` — Manage Fernet-encrypted provider API keys.
- `GET /api/brain/telemetry` · `POST /api/brain/telemetry` · `GET /api/brain/telemetry/stats` — Record and read model telemetry logs.
- `GET /api/brain/memories` · `POST /api/brain/memories` · `DELETE /api/brain/memories/{fact_id}` — Manage persistent cross-session facts shown in the Memory Timeline.

---

## 6. Multimodal Audio Studio (`/api/audio`)

- `POST /api/audio/transcribe` — Transcribe spoken audio blobs using configured multimodal Google Gemini inference.
- `GET /api/audio/tts` — Convert text responses into an audio stream for playback.

---

## 7. Workspace Productivity Modules & Publishing

### Tasks (`/api/tasks`)
- `GET /api/tasks` · `POST /api/tasks` · `PUT /api/tasks/{task_id}` · `DELETE /api/tasks/{task_id}`
- `GET /api/tasks/export`, `/export/excel`, `/export/pdf`, `/export/docx`, `/export/md`
- `POST /api/tasks/{task_id}/export/jira` — Push workspace task directly to Jira.

### Calendar Events (`/api/events`), Inbox Emails (`/api/emails`), & Notes (`/api/notes`)
- `GET/POST /api/events` · `PUT/DELETE /api/events/{event_id}`
- `GET/POST /api/emails` · `PUT/DELETE /api/emails/{email_id}`
- `GET/POST /api/notes` · `PUT/DELETE /api/notes/{note_id}` · `POST /api/notes/{note_id}/ai-action`

### Reports & Third-Party Publishing (`/api/reports`, `/api/research-sessions`)
- `POST /api/reports/generate` · `GET /api/reports/history`
- `GET /api/reports/{report_id}/export`, `/export/pdf`, `/export/docx`, `/export/xlsx`
- `POST /api/reports/{report_id}/publish/slack` · `/publish/teams` · `/publish/notion` · `/publish/confluence` · `/publish/jira`

---

## 8. Sandboxed Tools, Integrations & Security Audits

### Tools (`/api/tools`)
- `POST /api/tools/execute` — Execute Python code inside an isolated sandbox timeout wrapper.
- `POST /api/tools/fetch-url` — Extract web content cleanly via SSRF-checked fetch / Jina Reader / Firecrawl.
- `POST /api/tools/search` — Query web search providers (Tavily / SerpAPI / Brave).
- `POST /api/tools/github/repo` · `POST /api/tools/github/issue` — Inspect GitHub repositories and open issues.

### Integrations, Audit Logs & System Health
- `GET /api/integrations` · `PUT /api/integrations` — Read and persist connected app webhook settings (Slack, Teams, Notion, Confluence, Jira, GitHub).
- `GET /api/audit-logs` · `GET /api/audit-logs/conversation/{conversation_id}` · `GET /api/audit-logs/{log_id}` — Query workspace audit log entries.
- `GET /api/models/` · `GET /api/health/` · `POST /api/contact`

---

## Common Error Codes

| HTTP Status | Meaning |
|---|---|
| `400` | Bad request (prompt injection blocked, invalid expression, or SSRF guard violation) |
| `401` | Missing, expired, or invalid JWT / webhook HMAC signature |
| `404` | Requested resource or workflow not found |
| `409` | Conflict (duplicate account or paused webhook workflow) |
| `422` | Pydantic schema validation failure |
| `429` | SlowAPI rate limit exceeded |
| `500` / `503` | Upstream dependency error or graceful shutdown in progress |
