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

## 4. Built-In Visual Automation Studio & DAG Engine

TriVisionX includes an end-to-end node-based automation engine (`workflow_compiler.py`, `dag_executor.py`, `workflow_routes.py`, `workflow_scheduler.py`):

```mermaid
flowchart LR
    Prompt["Natural Language Prompt"] -->|POST /api/workflows/compile| Compiler["Workflow Compiler"]
    Compiler --> Canvas["Interactive Studio Canvas (trigger_d · agent_wide · sub_circle · wait_stadium · tiles)"]
    Webhook["HMAC Signed Webhook / Cron Job"] --> Executor["Topological DAG Executor"]
    Canvas -->|Save & Run| Executor
    Executor -->|Bind target_handle: model/memory/tools| Agent["AI Agent Sub-Pods (Claude · Gemini · GPT-4o · RAG)"]
    Executor -->|GET /api/workflows/:id/stream| Trace["Live Emerald Canvas Trace & JSON Snapshots"]
```

### Node Semantics & Execution
- **D-Pill Triggers (`trigger_d`)**: `webhook_inbound`, `cron_schedule`, `github_event`, `email_received`, `document_uploaded`, `manual_trigger`.
- **AI Agent Hubs (`agent_wide`) & Sub-Pods (`sub_circle`)**: Edges targeting `model`, `memory`, or `tools` attach LLM providers (`llm_model_google`, `llm_model_anthropic`, `llm_model_openai`, `llm_model_groq`, `llm_model_ollama`), vector RAG searches, or HTTP/app integrations directly onto the connected AI Agent runtime.
- **Human-in-the-Loop Wait Capsules (`wait_stadium`)**: Support pause/approval workflows (`delay_wait`) before downstream dispatches.
- **Control Flow & Sandbox (`action_tile`, `branch_tile`, `switch_tile`, `merge_tile`)**: Supports `if_condition` true/false routing, `switch_router`, `merge_branches` fan-in synchronization, and AST-safe `python_transform` sandbox execution.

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
