# TriVisionX AI — System Architecture & Data Flow

This document describes the end-to-end architecture of **TriVisionX AI**, covering client-server topology, ingress security middleware, LangGraph multi-agent orchestration, the built-in Visual Automation Studio DAG engine, Pinecone multimodal RAG retrieval, and Brain Key credential isolation.

---

## 1. Three-Layer System Topology

TriVisionX separates concerns cleanly across three cooperating layers:

- **Workspace & Studio Client (`Next.js 16` · `React 19` · `Tailwind CSS v4` · `shadcn/ui`)**:
  - Minimalist streaming chat panel (`ChatPane.jsx`, `Composer.jsx`), integrated workspace productivity dashboards (Email, Calendar, Kanban Tasks, Notes, Document Library, Competitive Intel, Memory Timeline, Brain Vault), and an interactive visual workflow canvas powered by `@xyflow/react` v13 (`AutomationStudio.tsx`).
- **Application Gateway & Orchestrator (`FastAPI` · `LangGraph` · `Pydantic v2`)**:
  - Async request routing, JWT + Google/GitHub OAuth2 verification, SlowAPI rate limiting, prompt-injection sanitization, Server-Sent Events (SSE) streaming, LangGraph Supervisor + subgraph orchestration, and DAG compilation/execution.
- **Persistence, Vector Index & AI Backends (`MongoDB Motor` · `Pinecone` · `Redis`)**:
  - Async MongoDB repositories for users, sessions, messages, workflows, execution logs, notes, tasks, events, and emails; Pinecone vector index storing document embeddings (`models/gemini-embedding-001`); optional Redis caching; and cloud/self-hosted LLM providers (Google Gemini, Anthropic Claude, OpenAI, Groq, Mistral, Cohere, Ollama, LM Studio, VLLM).

---

## 2. Ingress Pipeline & Middleware Stack

```mermaid
sequenceDiagram
    autonumber
    Client->>FastAPI Gateway: HTTPS / SSE Request (Bearer JWT)
    FastAPI Gateway->>Middleware: TrustedHost + RequestLogger + CORS
    Middleware->>Middleware: SlowAPI Rate Limiter & Prompt Injection Guard
    alt Shutdown Active
        Middleware-->>Client: 503 Service Unavailable
    else Active Request
        Middleware->>Route Controller: Dispatch Route
        Route Controller->>MongoDB / Redis: Async Read/Write State
        opt LangGraph Chat Stream
            Route Controller->>LangGraph Engine: Supervisor Intent Routing
            LangGraph Engine->>Pinecone: MMR Vector Query (Google Embeddings)
            Pinecone-->>LangGraph Engine: Chunks + Metadata
            LangGraph Engine->>LLM Provider: Streaming Inference
            LLM Provider-->>Client: Progress & Token SSE Frames
        end
        opt Automation Studio Execution
            Route Controller->>DAG Executor: Topological Graph Walk + Sub-Pods
            DAG Executor-->>Client: Node Trace SSE Stream
        end
    end
```

### Runtime Safeguards
1. **Graceful Shutdown (`GracefulShutdownMiddleware`)**: Rejects new traffic with `503` on shutdown while notifying active SSE streams and draining in-flight requests cleanly up to an 8-second window.
2. **SSE-Safe Compression (`CompressionMiddleware`)**: Compresses standard JSON payloads while excluding streaming routes (`/api/chat/`, `/api/documents/upload/stream`, workflow SSE).
3. **Input & URL Guards**: Scans incoming prompts (`scan_text` / `sanitize`) for injection patterns and validates outbound workflow/tool URLs via `validate_public_url` to block SSRF access to internal metadata IPs.
4. **Fernet Brain Key Vault**: Third-party provider keys are encrypted with Fernet at rest and decrypted in-memory only when compiling or executing authenticated agent/workflow requests.

---

## 3. LangGraph Multi-Agent Orchestrator

A **Supervisor router** classifies requests and dispatches them into six specialized cyclic `StateGraph` pipelines backed by shared typed state (`query`, `conversation_id`, `user_id`, `selected_llm_provider`, `selected_llm_model`, `retrieved_docs`, `citations`, `summary`, `generated_code`, `code_review`, `test_results`, `analysis_results`, `final_output`):

```mermaid
flowchart TD
    Sup[Supervisor Router] --> Planner[Planner Node]
    Planner -->|Research| Retriever[Pinecone MMR Retriever]
    Planner -->|Coding| CodeGen[Code Generator]
    Planner -->|Data| DataAnalyst[Data Analyst]
    Planner -->|Competitive| WebComp[Web + RAG Competitive]
    Planner -->|Summary / Tech| Summarizer[Summarizer]

    Retriever --> Citation[Citation Validator]
    Citation --> Summarizer
    CodeGen --> CodeReview[Code Review] --> Testing[Test Runner] --> Reporter[Reporter Output]
    WebComp --> Summarizer
    DataAnalyst --> Summarizer
    Summarizer --> Reporter
```

- **Research Workflow**: Executes MMR vector retrieval against Pinecone, verifies chunk relevance, deduplicates source citations, and streams Markdown with reference heatmaps.
- **Coding Workflow**: Synthesizes typed implementations, audits edge cases/complexity, drafts tests, and packages outputs cleanly.
- **Competitive Intelligence Workflow**: Blends live web crawls (Jina Reader, Firecrawl, Tavily, Brave, SerpAPI) with workspace documents into comparison matrices.
- **Data Analysis Workflow**: Parses tabular spreadsheets/CSV structures to produce statistical breakdowns.

---

## 4. Built-In Intelligent Automation Studio & DAG Engine

TriVisionX includes a dual-mode Intelligent Automation Studio (`workflow_planner.py`, `workflow_compiler.py`, `dag_executor.py`, `workflow_routes.py`, `workflow_scheduler.py`):

- **Mode A (AI-Powered Guided Workflow Studio)**: Natural-language prompt -> contextual clarifying questions (`POST /api/workflows/ai/clarify`) -> editable 16-section Markdown & structured specification (`POST /api/workflows/ai/plan`, `PUT /api/workflows/ai/docs/{id}`) -> explicit operator approval gate (`POST /api/workflows/ai/docs/{id}/approve`) -> allowlisted DAG generation (`POST /api/workflows/ai/generate`) -> validation & save/deploy.
- **Mode B (Manual Visual Builder + Non-Destructive Copilot)**: Visual React Flow builder (`frontend/components/studio/`) with typed schema inspectors (`NODE_FIELD_SCHEMAS`), connection/cycle validation, Undo/Redo, Copy/Paste, JSON Import/Export, immutable version rollback (`workflow_versions`), and a non-destructive AI Copilot & Optimizer (`POST /api/workflows/ai/copilot`) proposing reviewable diff patches.

```mermaid
flowchart LR
    ModeSelect["Mode Selection"] -->|Mode A| Clarify["Clarify + 16-Section Spec"]
    Clarify -->|Explicit Approval Gate| Compiler["Allowlisted DAG Compiler"]
    ModeSelect -->|Mode B| Canvas["Manual Builder + Copilot Diffs"]
    Compiler --> Canvas
    Webhook["HMAC + Timestamp Webhook / Cron"] --> Executor["Durable DAG Executor"]
    Canvas -->|Save, Dry Run & Execute| Executor
    Executor -->|HITL Gate| Approvals["Approvals Inbox -> Pause / Resume"]
    Executor -->|GET /api/workflows/:id/stream?run_id=| Trace["Execution Monitor & SSE Replay"]
```

### Node Semantics, Governance & Execution
- **D-Pill Triggers (`trigger_d`)**: `webhook_inbound` (requiring non-empty HMAC-SHA256 signature verification), `cron_schedule` (timezone-aware), `github_event`, `email_received`, `document_uploaded` (triggered on both standard and streaming document uploads), `manual_trigger`.
- **AI Agent Hubs (`agent_wide`) & Sub-Pods (`sub_circle`)**: Edges targeting `model`, `memory`, or `tools` attach LLM providers (`llm_model_*`), bound Pinecone `rag_knowledge_search` (`user:{user_id}` namespace), or external tools directly onto the connected AI Agent runtime and log Brain telemetry.
- **Human-in-the-Loop Checkpoints & Durable Runs (`workflow_executions`, `workflow_approvals`)**: Per-node `requires_approval`, `disabled`, `retry_count`, `timeout_seconds`, and `credential_ref` policies pause durable executions (`PAUSED_APPROVAL`) until approved or rejected via the Approvals Inbox, with cancellation and SSE `run_id` replay.
- **Control Flow & Sandbox (`action_tile`, `branch_tile`, `switch_tile`, `merge_tile`)**: Supports `if_condition` true/false routing with ReDoS guards, `switch_router` (`case_N` / `default` handles), `merge_branches` fan-in synchronization, `python_transform` passing `$json` out-of-band without AST string interpolation, and SSRF-validated external HTTP requests with manual redirect validation.

---

## 5. Multimodal RAG & Storage Flow

```mermaid
flowchart LR
    Doc["PDF / DOCX / XLSX / PPTX / Code / Image"] -->|POST /api/documents/upload| Parser["Universal Parser + Gemini Vision OCR"]
    Parser --> Chunker["Window Chunker"]
    Chunker --> Embedder["Google GenAI Embeddings (gemini-embedding-001)"]
    Embedder --> Pinecone[(Pinecone Index - User & Filename Filtered)]
    Client["Next.js Client"] --> Gateway["FastAPI Gateway"] --> Mongo[(MongoDB Atlas Async Repositories)]
    Mongo --> Entities["Users · Sessions · Messages · Workflows · Logs · Tasks · Events · Notes · Emails · Memories"]
```

1. **Multimodal Ingestion**: PDFs automatically fall back to Gemini Vision OCR for scanned pages; Word, Excel, PowerPoint, source code, and image files extract structured text blocks.
2. **Vector Isolation**: Every Pinecone chunk stores user and filename metadata so retrieval stays scoped strictly to the authenticated owner.
3. **Long-Term Memory**: Key facts persist in `/api/brain/memories` and power the **Memory Timeline** view across conversations.

---

## 6. Deployment Topology

- **Backend**: Multi-stage Python `Dockerfile` (`index.py` via Uvicorn) connecting to MongoDB Atlas, Pinecone, and optional Redis.
- **Frontend**: Next.js 16 standalone production bundle (`frontend/Dockerfile` or Vercel deployment targeting `frontend/` with `NEXT_PUBLIC_API_BASE_URL`).
