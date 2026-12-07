<div align="center">
  <img src="frontend/public/icon.svg" alt="TriVisionX AI Logo" width="84" height="84" />

  <h1>TriVisionX AI</h1>

  <p>
    <strong>Enterprise AI Research Automation, Multi-Agent LangGraph Orchestration & Visual Workflow Studio</strong>
  </p>

  <p>
    <a href="https://www.python.org/"><img alt="Python 3.11+" src="https://img.shields.io/badge/Python-3.11%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" /></a>
    <a href="https://nextjs.org/"><img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16.1.6-000000?style=for-the-badge&logo=next.js&logoColor=white" /></a>
    <a href="https://react.dev/"><img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" /></a>
    <a href="https://fastapi.tiangolo.com/"><img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Async%20API-009688?style=for-the-badge&logo=fastapi&logoColor=white" /></a>
    <a href="https://www.langchain.com/langgraph"><img alt="LangGraph" src="https://img.shields.io/badge/LangGraph-Multi--Agent-1C3C3C?style=for-the-badge" /></a>
    <a href="https://www.mongodb.com/"><img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Motor%20Async-47A248?style=for-the-badge&logo=mongodb&logoColor=white" /></a>
    <a href="https://tailwindcss.com/"><img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind%20CSS-v4%20%2B%20shadcn%2Fui-0F172A?style=for-the-badge" /></a>
    <a href="License"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge" /></a>
  </p>

  <p>
    <a href="#overview">Overview</a> ·
    <a href="#key-features">Key Features</a> ·
    <a href="#screenshots--demo">Screenshots / Demo</a> ·
    <a href="#tech-stack">Tech Stack</a> ·
    <a href="#system-architecture">Architecture</a> ·
    <a href="#installation">Installation</a> ·
    <a href="#api-documentation">API Docs</a> ·
    <a href="#security">Security</a>
  </p>
</div>

---

## Overview

**TriVisionX AI** is a full-stack enterprise AI research automation platform that connects conversational multi-agent reasoning, multimodal RAG document intelligence, encrypted multi-provider LLM routing, workspace productivity suites, and an interactive visual workflow automation studio inside a single dark/light shadcn workspace.

Instead of scattering research threads, vector retrieval, API key management, and automation pipelines across separate tools, TriVisionX unifies them on three connected layers:

1. **Workspace & Visual Studio Layer (`Next.js 16` + `React 19`)** — Minimalist streaming AI chat with verified inline citations, voice transcription/playback, integrated productivity views (Inbox, Calendar, Kanban Tasks, Notes, Analytics), and a canvas-first `@xyflow/react` workflow studio.
2. **Orchestration & Automation Layer (`FastAPI` + `LangGraph`)** — A dynamic Supervisor router dispatching across specialized reasoning graphs paired with a single-prompt workflow DAG compiler, background cron scheduler, AST-safe Python sandbox, and real-time SSE telemetry streams.
3. **Knowledge, Models & Vault Layer (`MongoDB` + `Pinecone` + `Redis`)** — Universal multimodal document parsing with Gemini Vision OCR fallback, Pinecone MMR semantic retrieval, persistent Memory Timeline facts, and Fernet-encrypted Brain Vault credentials for cloud and local LLMs.

---

## Key Features

### 1. Intelligent Automation Studio: AI-Guided Mode A & Visual Manual Mode B (`/dashboard/workflows`)
- **Dual-Mode Workflow Studio (`ModeSelectionView`)**:
  - **Mode A (AI-Powered Guided Mode — `AiWorkflowWizard`)**: Describe an automation -> contextual clarifying Q&A (`/ai/clarify`) -> editable **16-section Architecture Specification** (`DocumentationEditor`, `.md` export, dirty re-approval checks) -> explicit **Approval Gate** (`/ai/docs/{id}/approve`) -> validated DAG compilation (`/ai/generate`).
  - **Mode B (Manual Visual Builder — `WorkflowCanvas` + `NodeInspector` + `StudioCopilotPanel`)**: Drag-and-drop React Flow builder with typed field schemas (`NODE_FIELD_SCHEMAS`), connection & cycle validation (`isValidConnection`), Undo/Redo, Copy/Paste, node search, JSON Import/Export, immutable version rollback (`/versions`), and a **non-destructive AI Copilot & Optimizer** proposing reviewable graph diffs.
- **Durable Executions, Dry-Run & Human-in-the-Loop Approvals (`ExecutionMonitorView`, `ApprovalsInbox`)**:
  - Per-node governance (`requires_approval`, `disabled`, `timeout_seconds`, `credential_ref`, `retry_count`), backend `dry_run` simulation, cancellation, `workflow_executions` persistence, Brain telemetry logging, and HITL pause/resume checkpoints (`/approvals/{id}/decide`).
- **Canvas-First Studio Ergonomics**: Floating frosted **Block Library** (`NodeCatalogPanel`) and **Node Inspector** (`NodeInspector`) drawers; searchable shadcn Command Block Picker; animated **Emerald Live Execution Traces** over SSE (`GET /api/workflows/{id}/stream?run_id=`); strict HMAC-SHA256 webhook verification with anti-replay timestamps; and cron scheduling.

### 2. LangGraph Supervisor & Specialized Multi-Agent Subgraphs (`/`, `/dashboard/agent-flow`, `/dashboard/competitive`)
- **Adaptive Supervisor Intent Routing**: Classifies incoming prompts and dispatches into specialized stateful `StateGraph` pipelines (`backend/src/agents/langgraph/graphs/`):
  - **Research Graph**: Plans search queries, retrieves Pinecone MMR context chunks, validates citations, synthesizes insights, and generates citation-backed Markdown reports.
  - **Coding Graph**: Plans implementation steps, generates code, runs automated review checks, drafts tests, and packages outputs cleanly.
  - **Competitive Intelligence Graph (`/dashboard/competitive`)**: Combines uploaded documents with live web intelligence to produce structured comparison matrices.
  - **Data Analysis, Technical & Summary Graphs**: Handle tabular analysis, architectural deep dives, and fast executive synthesis.
- **Citation Verification & Interactive Agent Flow**: Deduplicated source citations with page/chunk metadata and confidence scores alongside live node execution traces on `/dashboard/agent-flow`.

### 3. Minimalist Chat Panel, Slash Commands & Audio Studio (`/`)
- **Focused Chat Workspace (`ChatPane.jsx`, `Composer.jsx`)**: Clean greeting state, centered composer, quick-launch pills (`Deep Research`, `Build Workflow`, `Python Sandbox`, `Web Search`), slash-command palette (`/`), pulsing stage progress (`ThinkingMessage`), hover actions (`Copy`, `Edit`, `Retry`, `Feedback`), and a **Prompt-to-Automation** bridge straight into the visual canvas.
- **Voice & Audio Studio (`/api/audio/*`)**: Microphone voice transcription (`POST /api/audio/transcribe`) and text-to-speech playback (`GET /api/audio/tts`).

### 4. Multimodal RAG & Document Library (`/dashboard/docs`)
- **Universal File Ingestion (`POST /api/documents/upload`, `/upload/stream`)**: Extracts text from **PDF** (with automatic **Gemini Vision OCR** fallback for scanned PDFs), **Word** (`.docx`, `.doc`, `.rtf`, `.odt`), **Spreadsheets** (`.xlsx`, `.xls`, `.csv`), **Presentations** (`.pptx`, `.ppt`), **Markdown / Code / Text**, **Images** (`.png`, `.jpg`, `.webp`, `.gif`, `.svg`), and **ZIP** archives.
- **Semantic Vector Isolation**: Indexes `models/gemini-embedding-001` embeddings into **Pinecone** isolated by user/filename metadata (`user:{user_id}`) with **Maximum Marginal Relevance (MMR)** re-ranking for diverse evidence chunks.

### 5. Brain Key Vault, Benchmarks & Memory Timeline (`/dashboard/brain`, `/dashboard/memory`)
- **Multi-Provider LLM Routing**: Pre-configured support for cloud providers (**Google Gemini**, **Anthropic Claude**, **OpenAI GPT-4o**, **Groq**, **Mistral**, **Cohere**) and local/custom endpoints (**Ollama**, **LM Studio**, **vLLM**, custom OpenAI-compatible URLs) with automatic provider failover.
- **BYOK Encrypted Key Storage & Benchmarking**: Stores user-supplied keys encrypted at rest with Fernet (`enc::`), exposes latency pings and throughput benchmarks (`/api/brain/providers/{id}/benchmark`), tracks token/request telemetry (`/api/brain/telemetry/stats`), and maintains persistent user facts inside the **Memory Timeline** (`/dashboard/memory`).

### 6. Integrated Workspace Productivity Suite (`/dashboard/*`)
- **Email Inbox & AI Co-Pilot**: Read, compose, categorize, and draft emails inside the workspace (`/api/emails`).
- **Calendar & Background Reminders**: Manage events with configurable automated email reminder triggers (`2d`, `1d`, `5h`, `1h`, `30m`, `5m`, `start`) via [event_notification_scheduler.py](backend/src/services/event_notification_scheduler.py) (`/api/events`).
- **Task Kanban & Export**: Track tasks with subtasks/progress, export as **Excel / PDF / DOCX / Markdown**, or push directly to **Jira** (`/api/tasks`).
- **Research Notes**: Organize workspace notes with inline AI actions (`summarize`, `rewrite`, `expand`) (`/api/notes`).
- **Executive Reports, Analytics & Integrations (`/dashboard/analytics`)**: Compile reports (`PDF`, `DOCX`, `XLSX`, `Markdown`), publish digests to **Slack**, **Microsoft Teams**, **Notion**, **Confluence**, or **Jira** (`/api/reports`), search GitHub repositories or create issues, and review workspace **Audit Logs** (`/api/audit-logs`).

### 7. Showcase Landing Platform (`/` & Marketing Routes)
- Interactive hero workflow visualizer (`AI Claim Agent`, `Parallel Merge`, `PR Security` presets with animated live packets), tabbed **Complete Platform Suite** & **Three-Layer Core Concept** explorers, official brand marks, and full **Light / Dark** theme support using Tailwind v4 semantic tokens.

---

## Screenshots / Demo

Try the live workspace interactively without creating an account on **`/demo`** (`frontend/app/demo/page.tsx`) or explore the visual node topologies directly on the landing canvas:

| Route | View | Interactive Capabilities |
|---|---|---|
| **`/`** | Showcase Landing & Hero Canvas | Switch live between `AI Claim Agent`, `Parallel Merge`, and `PR Security` workflows, inspect multi-layer architecture, and preview dashboard modules in light/dark mode. |
| **`/demo`** | No-Auth Live Guest Demo | Explore the streaming Chat Panel, quick-launch mode pills, composer tools, and workspace navigation without signing in. |
| **`/dashboard/workflows`** | Visual Automation Studio | Compile natural-language prompts into typed DAGs, drag nodes/sub-pods onto the canvas, configure parameters, and stream emerald SSE execution traces. |
| **`/dashboard/agent-flow`** | LangGraph Flow Visualizer | Inspect Supervisor intent classification and real-time multi-subgraph routing across nodes. |
| **`/dashboard`** & **`/dashboard/*`** | Unified Command Dashboards | Manage **Brain Vault**, **Docs Library** (`/dashboard/docs`), **Memory Timeline** (`/dashboard/memory`), **Competitive Intel** (`/dashboard/competitive`), **Analytics** (`/dashboard/analytics`), **Email**, **Calendar**, **Tasks**, and **Notes**. |

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js `16.1.6` (App Router), React `19.2`, TypeScript `5.9.3`, Tailwind CSS `v4`, shadcn/ui & Radix UI, `@xyflow/react` `v13`, Motion / Framer Motion `v12`, Lucide React, Recharts, `next-themes` |
| **Backend & Orchestration** | Python `3.11+`, FastAPI, Uvicorn, Pydantic v2 (`pydantic-settings`), LangGraph, LangChain (`langchain-core`, `-community`), APScheduler, `slowapi` |
| **Databases & Caching** | MongoDB / MongoDB Atlas (`motor` + `pymongo` async repositories), Pinecone Serverless/Pod Index (`langchain-pinecone`), Redis (`redis.asyncio`, optional response cache) |
| **AI, Search & Parsers** | Google Gemini, Anthropic Claude, OpenAI, Groq, Mistral, Cohere, Ollama, LM Studio, vLLM, PyMuPDF (`fitz`), `pypdf`, `python-docx`, `openpyxl`, `python-pptx`, `reportlab`, Tavily, Brave Search, SerpAPI, Jina Reader, Firecrawl |
| **Security & Quality** | `cryptography` (Fernet), `python-jose` (HS256 JWT), `bcrypt`, `httpx`, Ruff, Pyright, Pytest (`pytest-asyncio`), ESLint `v9`, Vitest `v4` + Testing Library |

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Next.js 16 Workspace & Landing"]
        UI["Chat Panel · Productivity Suite · Brain & RAG Views"]
        Studio["Visual Automation Studio (@xyflow/react v13)"]
    end

    subgraph Gateway["FastAPI API Gateway"]
        MW["CORS · TrustedHost · RequestLogger · Prompt Injection Guard · SlowAPI · GracefulShutdown"]
        Auth["JWT + bcrypt + Google / GitHub OAuth2"]
        Routes["Chat · Workflows · Docs · Brain Vault · Workspace CRUD · Audio · Tools · Audit"]
    end

    subgraph Orchestration["AI & Automation Core"]
        LG["LangGraph Supervisor + Specialized Subgraphs"]
        Engine["Workflow Compiler · Topological DAG Executor · Cron & Event Schedulers"]
        Guards["SSRF Public URL Guard · HMAC Webhooks · AST Python Sandbox"]
    end

    subgraph Data["Persistence, Cache & Model Providers"]
        Mongo[(MongoDB Async)]
        Pinecone[(Pinecone Vector Index)]
        Redis[(Redis Cache - Optional)]
        LLMs["Cloud & Local LLMs (Gemini, Claude, GPT-4o, Groq, Mistral, Cohere, Ollama)"]
    end

    UI -->|HTTPS / SSE| Gateway
    Studio -->|Compile / Execute / Stream| Gateway
    Gateway --> Orchestration
    Orchestration --> Mongo
    Orchestration --> Pinecone
    Gateway --> Redis
    Orchestration --> LLMs
```

For sequence diagrams covering ingress safeguards, subgraph routing, and DAG execution semantics, see [docs/architecture_design.md](docs/architecture_design.md).

---

## Project Structure

```text
trivisionx-ai/
├── backend/
│   ├── src/
│   │   ├── agents/langgraph/       # Supervisor dispatcher, graph factory, specialized graphs & nodes
│   │   ├── api/routes/             # auth, google/github oauth, chat, conversations, workflows, documents,
│   │   │                           # brain, audio, tasks, events, emails, notes, reports, tools, audit, health
│   │   ├── core/                   # config (pydantic-settings), JWT/Fernet security, rate limiter, Redis cache, HTTP pool
│   │   ├── database/mongodb/       # async Motor connection, index bootstrap, and typed domain repositories
│   │   ├── intelligence/           # Zero-LLM local response router, normalizer & semantic cache
│   │   ├── middleware/             # SSE-safe gzip compression, request telemetry logger, prompt injection guard
│   │   ├── schemas/                # Pydantic v2 request/response contracts & PyObjectId validators
│   │   ├── rag/                    # universal document loaders, Gemini Vision OCR, chunkers, Pinecone MMR retriever
│   │   ├── services/               # chat SSE streamer, DAG compiler/executor, schedulers, exports, integrations
│   │   ├── tools/                  # AST Python sandbox, SSRF-safe web search/fetch, file & GitHub tools
│   │   └── workflows/              # end-to-end research workflow orchestrator
│   ├── tests/                      # pytest suite (DAG, RAG, planner, supervisor, memory, vision, voice, security)
│   ├── Dockerfile                  # multi-stage non-root Python 3.11 FastAPI container
│   ├── index.py                    # backend entrypoint (http://localhost:8000)
│   ├── pyproject.toml              # Ruff, Pyright, and Pytest configuration
│   └── requirements.txt            # Python runtime dependencies
│
├── frontend/
│   ├── app/
│   │   ├── (marketing)/            # landing page, pricing, features, docs, security, guides, about, contact
│   │   ├── dashboard/              # main dashboard + workflows, agent-flow, docs, competitive, memory, analytics
│   │   ├── demo/                   # no-login interactive guest preview route
│   │   └── login/, signup/, setting/
│   ├── components/
│   │   ├── studio/                 # StudioNode, PacketEdge, WorkflowCanvas, NodeCatalogPanel, NodeInspector
│   │   ├── flow/                   # landing Hero, WorkflowShowcase, PlatformSuite, CoreConcept, BrandLogos
│   │   ├── ui/                     # shadcn/ui + Radix primitives & Tailwind v4 components
│   │   ├── AutomationStudio.tsx    # prompt-to-DAG studio orchestrator
│   │   ├── ChatPane.jsx            # minimalist streaming chat UI, slash commands & voice controls
│   │   └── *Dashboard.tsx          # Brain, Email, Calendar, Tasks, Notes, Analytics, Integrations, Competitive
│   ├── lib/                        # API base config & SSE workflow stream parser
│   ├── __tests__/                  # Vitest + React Testing Library test suite
│   ├── Dockerfile                  # Bun builder + Node standalone runtime container
│   └── package.json                # Next.js 16 dependencies & lint/build scripts
│
├── docs/                           # Architecture design, Automation Studio audit & REST/SSE API reference
├── scripts/dev.js                  # Unified local runner (auto-bootstraps venv & starts backend + frontend)
├── workflows/n8n/                  # Reference JSON automation workflow templates
├── .github/workflows/              # Backend CI, Frontend CI, CodeQL, Deploy & Azure Container Apps workflows
├── docker-compose.yml              # Combined local backend + frontend Docker Compose stack
├── render.yaml                     # Render Blueprint deployment spec
├── run.ps1 / run.sh                # Windows PowerShell & Unix quick-launch scripts
├── License                         # MIT License
└── package.json                    # Root npm workspace scripts (`npm run dev`)
```

---

## Installation

### Prerequisites
- **Python `3.11` or `3.12`** (backend)
- **Node.js `20+`** or **Bun `1.0+`** (frontend)
- **MongoDB** URI (MongoDB Atlas or local MongoDB instance)
- **Pinecone** API key & index (recommended for RAG/document vector search)
- At least one **LLM API key** (e.g., `GOOGLE_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`) or a running local model endpoint (**Ollama**, **LM Studio**, **vLLM**)

### 1. Clone the Repository

```bash
git clone https://github.com/sopanmunde/trivisionx-ai.git
cd trivisionx-ai
```

### 2. Install Backend Dependencies

```bash
cd backend
python -m venv .venv

# macOS / Linux
source .venv/bin/activate

# Windows PowerShell
.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

### 3. Install Frontend Dependencies

```bash
cd ../frontend
npm install   # or: bun install
```

> **Windows PowerShell note:** If PowerShell execution policy blocks `npm` or `npx`, use `npm.cmd` and `npx.cmd`.

---

## Environment Variables

Copy the example templates and provide your own local values (never commit `.env` files):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Backend (`backend/.env`)

Defined in [backend/src/core/config.py](backend/src/core/config.py), [backend/.env.example](backend/.env.example), and [backend/src/main.py](backend/src/main.py):

| Category | Variable | Purpose / Default |
|---|---|---|
| **Core & Auth** | `MONGODB_URL`, `DATABASE_NAME` | MongoDB connection URI and database name (`trivisionx_ai`) |
| **Security & JWT** | `SECRET_KEY`, `ENCRYPTION_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT signing key (required `>= 32` chars when `DEBUG=false`), optional separate Fernet vault key, `HS256`, `1440` |
| **CORS & Hosts** | `FRONTEND_URL`, `DEBUG`, `ALLOWED_HOSTS` | Allowed frontend origin (`http://localhost:3000`), debug mode (`false` in prod), optional comma-separated `TrustedHostMiddleware` hostnames |
| **OAuth2 (Optional)** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `REDIRECT_URI` | Google & GitHub SSO credentials and callback origin (`http://localhost:3000/login`) |
| **Pinecone & Embeddings** | `PINECONE_API_KEY`, `PINECONE_INDEX_NAME`, `PINECONE_ENVIRONMENT`, `EMBEDDING_PROVIDER`, `EMBEDDING_MODEL`, `EMBEDDING_DIMENSION` | Vector index settings (`models/gemini-embedding-001`, dimension `384`, chunk/retrieval tuning via `CHUNK_SIZE`, `CHUNK_OVERLAP`, `RETRIEVAL_TOP_K`) |
| **Cloud LLMs** | `DEFAULT_LLM_PROVIDER`, `GOOGLE_API_KEY`, `GEMINI_MODEL`, `ANTHROPIC_API_KEY`, `ANTHROPIC_CHAT_MODEL`, `OPENAI_API_KEY`, `OPENAI_CHAT_MODEL`, `GROQ_API_KEY`, `GROQ_CHAT_MODEL`, `MISTRAL_API_KEY`, `MISTRAL_CHAT_MODEL`, `COHERE_API_KEY`, `COHERE_CHAT_MODEL` | Default provider (`google`) plus optional server-wide cloud keys and model overrides (can also be supplied per-user via Brain Vault) |
| **Local LLMs** | `OLLAMA_ENDPOINT`, `LMSTUDIO_ENDPOINT`, `VLLM_ENDPOINT`, `CUSTOM_ENDPOINT` | Base URLs for self-hosted/local inference servers |
| **Web, Voice & Tools** | `TAVILY_API_KEY`, `SERPAPI_API_KEY`, `BRAVE_API_KEY`, `FIRECRAWL_API_KEY`, `JINA_API_KEY`, `GITHUB_TOKEN`, `ELEVENLABS_API_KEY`, `CODE_EXECUTION_TIMEOUT_SECONDS`, `CODE_EXECUTION_WORKSPACE` | Optional web search/crawl APIs, GitHub tool token, voice TTS fallback, and Python sandbox settings |
| **Cache & Email** | `REDIS_URL`, `REDIS_TTL_SECONDS`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `RATE_LIMIT_PER_MINUTE` | Optional Redis cache (`3600`s TTL), SMTP calendar/report reminders, and rate limiting (`60` RPM) |

### Frontend (`frontend/.env` or `frontend/.env.local`)

| Variable | Purpose / Default |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Backend API base URL consumed by [frontend/lib/api.ts](frontend/lib/api.ts) and [workflow-stream.ts](frontend/lib/workflow-stream.ts) (defaults to `http://localhost:8000/api`) |

---

## Running Locally

### Option A: Single Command From Root (Recommended)

`scripts/dev.js` checks/creates `backend/.venv` and installs dependencies if missing, then launches both FastAPI and Next.js together:

```bash
npm run dev          # Windows PowerShell: npm.cmd run dev
```

Or use the platform helper scripts directly:

```powershell
# Windows PowerShell
.\run.ps1
```

```bash
# macOS / Linux
chmod +x run.sh && ./run.sh
```

- **Frontend App:** `http://localhost:3000`
- **Live Guest Demo:** `http://localhost:3000/demo`
- **Backend API & Swagger Docs:** `http://localhost:8000/docs`

### Option B: Run Services Separately

**Backend (`backend/`):**
```bash
python index.py
```

**Frontend (`frontend/`):**
```bash
npm run dev          # or: bun dev
```

### Option C: Docker Compose

```bash
docker compose up --build
```

Runs `trivisionx-ai-backend` on port `8000` (with health check on `/api/health/`) and `trivisionx-ai-frontend` on port `3000`.

---

## API Documentation

Interactive OpenAPI documentation is automatically served when the backend is running:
- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`
- **Full Endpoint Guide:** [docs/api/API_REFERENCE.md](docs/api/API_REFERENCE.md)

| Domain | Key Endpoints |
|---|---|
| **Auth & OAuth2** | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT/DELETE /api/auth/me`, `/api/auth/google/*`, `/api/auth/github/*` |
| **Chat & Conversations** | `POST /api/chat` (SSE), `GET/POST /api/conversations/`, `GET /api/conversations/{id}/messages`, `DELETE /api/conversations/{id}` |
| **Automation Studio** | `GET /api/workflows/catalog`, `POST /api/workflows/compile`, `GET/POST /api/workflows`, `GET/PUT/DELETE /api/workflows/{id}`, `POST /{id}/run`, `POST /{id}/execute`, `GET /{id}/stream` (SSE), `GET /{id}/logs`, `POST /api/workflows/hooks/{token}`, `POST /{id}/webhook/rotate` |
| **RAG Documents** | `POST /api/documents/upload`, `POST /api/documents/upload/stream`, `GET /api/documents`, `GET /api/documents/{id}/download`, `DELETE /api/documents/{id}` |
| **Brain Vault & Memory** | `GET/PUT /api/brain/providers`, `POST /providers/{id}/ping`, `/benchmark`, `GET/POST/PUT/DELETE /api/brain/keys`, `/telemetry`, `/memories` |
| **Audio Studio** | `POST /api/audio/transcribe`, `GET /api/audio/tts` |
| **Workspace Modules** | `/api/tasks` (+ `/export/{excel,pdf,docx,md}`, `/{id}/export/jira`), `/api/events`, `/api/emails`, `/api/notes` (+ `/{id}/ai-action`), `/api/integrations` |
| **Reports, Tools & Audit** | `/api/reports/{generate,history}`, `/{id}/export/{pdf,docx,xlsx}`, `/{id}/publish/{slack,teams,notion,confluence,jira}`, `/api/tools/{execute,fetch-url,search,github/*}`, `/api/audit-logs`, `/api/models/`, `/api/health/`, `/api/contact` |

---

## Deployment

The repository ships with production-ready container builds, PaaS blueprints, and GitHub Actions deployment workflows:

1. **Container Builds ([backend/Dockerfile](backend/Dockerfile) & [frontend/Dockerfile](frontend/Dockerfile))**
   - Backend builds a non-root `python:3.11-slim` multi-stage image serving `uvicorn index:app --host 0.0.0.0 --port 8000`.
   - Frontend uses `oven/bun:1-alpine` + Next.js standalone build running on `node:20-alpine` port `3000` with build-time `NEXT_PUBLIC_API_BASE_URL`.
2. **Vercel + Render (`render.yaml`)**
   - Deploy `frontend/` to Vercel (or Render via [render.yaml](render.yaml)) with `NEXT_PUBLIC_API_BASE_URL` pointing to your deployed backend `/api` URL.
   - Deploy `backend/` on Render using [render.yaml](render.yaml) (auto-generates `SECRET_KEY`, enforces `DEBUG=false`, and sets `FRONTEND_URL`).
3. **Azure Container Apps (`.github/workflows/azure-deploy.yml`, `frontend-deploy.yml`)**
   - Automated container build and push to Azure Container Registry (`ACR_LOGIN_SERVER`, `ACR_USERNAME`, `ACR_PASSWORD`, `AZURE_CREDENTIALS` repository secrets) targeting `trivisionx-backend` and `trivisionx-frontend`.
4. **Production Checklist**
   - Set `DEBUG=false` and provide a random `SECRET_KEY` of at least 32 characters (plus optional dedicated `ENCRYPTION_KEY` for Brain secret rotation stability).
   - Set `FRONTEND_URL` to your exact HTTPS origin and restrict `ALLOWED_HOSTS` to valid production domains.

---

## Security

Security controls implemented across [backend/src/core/security.py](backend/src/core/security.py), middleware, and routes:

- **Authentication & Password Storage**: Passwords hashed with salted `bcrypt` (`rounds=10`, SHA-256 pre-hashed cleanly for passwords exceeding 72 UTF-8 bytes) alongside stateless HS256 JWT tokens (`python-jose`), **Google OAuth2**, and **GitHub OAuth2**.
- **Brute-Force Account Lockout**: Enforces temporary 15-minute lockouts after 5 consecutive failed login attempts (`MAX_FAILED_ATTEMPTS = 5`, `LOCKOUT_DURATION_MINUTES = 15`).
- **Fernet Encrypted Secret Vault**: API keys stored through Brain Vault are encrypted at rest via `cryptography.fernet.Fernet` keyed by SHA-256 derivation of `ENCRYPTION_KEY` / `SECRET_KEY` (`enc::` prefix) and returned masked in API responses.
- **Prompt Injection Sanitization ([prompt_injection_guard.py](backend/src/middleware/prompt_injection_guard.py))**: Normalizes Unicode (`NFKC`), strips zero-width obfuscation characters, and scans prompts against injection signatures.
- **SSRF & Webhook Protections**: Outbound fetch/webhook URLs pass `validate_public_url` to block localhost/private/cloud-metadata IP ranges; inbound automation webhooks validate optional **HMAC-SHA256** signatures with rotatable secrets.
- **Sandboxed Execution & Perimeter Controls**: Python code execution runs through AST safety guards and bounded timeouts; `SlowAPI` enforces per-route rate limits; `TrustedHostMiddleware`, strict CORS origin matching, SSE-aware `CompressionMiddleware`, and `GracefulShutdownMiddleware` protect availability.
- **Vulnerability Disclosure**: Report security issues privately via [.github/SECURITY.md](.github/SECURITY.md).

---

## Testing

### Backend (`backend/`)

```bash
# Activate virtual environment first (.\.venv\Scripts\Activate.ps1 on Windows)
python -m pytest                 # Full backend pytest suite (set mock env vars or local .env)
python -m pytest tests/test_workflow_dag.py -q
uvx ruff check src tests         # Linting & security checks
uvx ruff format src tests        # Code formatting
uvx pyright src tests            # Static type checking
```

### Frontend (`frontend/`)

```bash
npm run lint                     # ESLint (Windows PowerShell: npm.cmd run lint)
npx tsc --noEmit                 # TypeScript verification (Windows: npx.cmd tsc --noEmit)
npx vitest run                   # Unit & UI tests (Windows: npx.cmd vitest run)
npm run build                    # Production Next.js build check
```

Automated GitHub Actions CI ([backend-ci.yml](.github/workflows/backend-ci.yml), [frontend-ci.yml](.github/workflows/frontend-ci.yml), and [codeql.yml](.github/workflows/codeql.yml)) runs linting, type-checking, tests, and static security scanning on pushes and pull requests to `main`.

---

## Roadmap

Planned engineering milestones aligned with the current codebase:

- Expanded workflow triggers & native third-party connector presets (building on templates in `workflows/n8n/`)
- Hardened CI parity for offline environment config and PDF rendering unit test mocks in `backend/tests/`
- Team-shared workspaces with fine-grained role-based access control (RBAC) for saved workflows and Brain presets
- Enhanced real-time workflow telemetry export & OpenTelemetry trace integration
- Native desktop/browser extension capture sources feeding directly into Pinecone workspaces

---

## Contributing

Contributions are welcome! Please read [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) and our [.github/CODE_OF_CONDUCT.md](.github/CODE_OF_CONDUCT.md) before opening a PR:

1. Fork the repository and create a branch (`feature/<name>`, `bugfix/<name>`, `docs/<name>`, or `refactor/<name>`).
2. Follow project conventions in [AGENTS.md](AGENTS.md) and ensure backend (`ruff`, `pytest`) and frontend (`eslint`, `tsc --noEmit`, `vitest`) checks pass.
3. Submit a pull request using `.github/ISSUE_TEMPLATE/` guidelines if linking an issue or feature request.

---

## License

This project is licensed under the **MIT License** — see the [License](License) file for full terms (`Copyright 2026 @sopanmude`).

---

## Author

**Sopan Munde** (`@sopanmude` / GitHub [`@sopanmunde`](https://github.com/sopanmunde))
- Repository: [github.com/sopanmunde/trivisionx-ai](https://github.com/sopanmunde/trivisionx-ai)
- Contact / Security: `sopanmunde5@gmail.com`
