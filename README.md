<div align="center">
  <img src="frontend/public/icon.svg" alt="TriVisionX AI" width="84" height="84" />

  <h1>TriVisionX AI</h1>

  <p>
    <strong>Unified AI Research, Multi-Agent Orchestration & Visual Workflow Automation Studio</strong>
  </p>

  <p>
    <a href="#platform-overview">Overview</a> ·
    <a href="#core-features">All Features</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#tech-stack">Tech Stack</a> ·
    <a href="#api-summary">API Summary</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#testing--quality">Testing</a>
  </p>

  <p>
    <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white" />
    <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" />
    <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Python%203.11+-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
    <img alt="LangGraph" src="https://img.shields.io/badge/LangGraph-Multi--Agent-1C3C3C?style=for-the-badge" />
    <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Motor%20Async-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
    <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind%20CSS-v4%20%2B%20shadcn%2Fui-0F172A?style=for-the-badge" />
  </p>
</div>

---

## Platform Overview

**TriVisionX AI** unifies conversational multi-agent AI research, multimodal RAG knowledge retrieval, encrypted multi-provider LLM routing, workspace productivity tools, and an n8n-inspired visual workflow automation studio inside a cohesive dark/light shadcn workspace.

Rather than splitting chat, knowledge search, and workflow orchestration into separate tools, TriVisionX shares one connected three-layer architecture:

1. **Unified Workspace & Chat Layer (`Next.js 16` + `React 19`)** — Calm, minimalist streaming chat with inline source citations, slash commands, voice transcription/playback, productivity modules (Inbox, Calendar, Kanban Tasks, Notes), and an interactive visual DAG studio.
2. **Orchestration & Automation Layer (`FastAPI` + `LangGraph`)** — Dynamic Supervisor intent routing across six specialized reasoning subgraphs paired with a prompt-to-DAG workflow compiler, human-in-the-loop approval waits, Python sandbox execution, and real-time SSE telemetry.
3. **Knowledge, Models & Vault Layer (`MongoDB` + `Pinecone` + `Redis`)** — Multimodal document ingestion with Gemini Vision OCR, Pinecone MMR semantic retrieval, persistent Memory Timeline facts, and Fernet-encrypted Brain credentials across cloud and self-hosted LLMs.

---

## Core Features

### 1. Visual Automation Studio & Prompt-to-DAG Compiler (`/dashboard/workflows`)
- **Single-Prompt DAG Synthesis**: Describe an automation in natural language (`POST /api/workflows/compile`) to generate a typed multi-node graph ready for editing and execution.
- **Distinct Structural Node Geometries** (`frontend/components/studio/`):
  - **D-Pill Triggers (`trigger_d`)**: Left-rounded capsules for Inbound Webhooks, Cron Schedules, GitHub PR/Push Hooks, Document Uploads, Inbound Mail, and Manual Runs.
  - **AI Agent Hubs (`agent_wide`)**: Wide orchestrator blocks featuring three bottom diamond handles (`Chat model*`, `Memory`, `Tool`) and quick-attach stubs.
  - **Circular LLM & Tool Sub-Pods (`sub_circle`)**: Drop-in circular nodes for **Anthropic Claude**, **Google Gemini**, **OpenAI GPT-4o**, **Groq Llama 3.3**, **Ollama Local**, RAG Memory, or external tools wired upward via curved dashed connectors.
  - **Wait & Human Approval (`wait_stadium`)**: Horizontal stadium capsules (`"Send and wait"`) that pause automation execution for stakeholder confirmation.
  - **Action, Logic, Branch & Merge Tiles (`action_tile`, `branch_tile`, `switch_tile`, `merge_tile`, `sticky_note`)**: Conditional `IF` gates, multi-case `Switch` routers, parallel `Merge` combiners, `{}` AST-safe Python transforms, Slack, MS Teams, Notion, Confluence, Jira, Gmail, Calendar, Tasks, Notes, and HTTP requests.
- **Canvas-First Workspace UX**:
  - Floating frosted **Block Library** (`NodeCatalogPanel`) and **Node Inspector** (`NodeInspector`) drawers hidden by default to maximize canvas space; accessible via toggle pills, bottom dock, double-click, or `Esc`.
  - Constrained **shadcn studio Command Block Picker** with instant category tabs (`All`, `Triggers`, `AI & LLMs`, `Flow`, `Apps`) and search filtering.
  - **Emerald Execution Traces & Snapshot Replay**: Watch running and completed wires illuminate green via live SSE streaming (`GET /api/workflows/{id}/stream`) with animated photon particles, inspect per-step Input/Output JSON payloads, replay past runs onto canvas nodes, or preview traces visually.
  - **Signed Webhooks & Cron Scheduling**: Trigger automations externally via HMAC-SHA256 signed webhook URLs (`POST /api/workflows/hooks/{token}`) with one-click secret rotation and background cron scheduling.

---

### 2. LangGraph Supervisor & Multi-Agent Engine (`/`, `/dashboard/agent-flow`)
- **Intelligent Supervisor Dispatcher**: Automatically classifies incoming chat prompts and routes execution across six specialized stateful subgraphs:
  - **Research Graph**: Plans context queries, runs Pinecone MMR retrieval, validates citation relevance, summarizes findings, and formats verified reports.
  - **Coding Graph**: Plans technical tasks, generates code implementations, performs automated code review, prepares tests, and packages tabbed outputs.
  - **Competitive Intelligence Graph (`/dashboard/competitive`)**: Combines internal documents and live web search to produce structured competitive positioning comparisons.
  - **Data Analysis Graph**: Evaluates tabular data workflows, runs computational insights, and structures executive takeaways.
  - **Technical & Summary Graphs**: Handles deep technical architectural breakdowns and rapid executive synthesis.
- **Citation Validation & Heatmaps**: Every claim references indexed source documents, chunk metadata, and confidence indicators inside `Message.jsx`.
- **Interactive Agent Flow Visualizer (`/dashboard/agent-flow`)**: Real-time visibility into LangGraph routing hops and agent execution steps.

---

### 3. Minimalist Chat Panel & Audio Studio (`/`)
- **Clean, Distraction-Free Interface** (`ChatPane.jsx`, `Composer.jsx`, `Header.jsx`):
  - Centered greeting, focused prompt composer, four quick-launch pills (`Deep Research`, `Build Workflow`, `Python Sandbox`, `Web Search`), compact pulsing stage indicator (`ThinkingMessage`), and hover-only action buttons (`Copy`, `Edit`, `Retry`, `Thumbs Up/Down`).
  - **Prompt-to-Automation Bridge**: Turn any prompt in the Chat composer directly into an executable visual graph inside Automation Studio.
  - **Slash Commands (`/`)**: Instant popup access to research modes, skills, integrations, and workspace views.
- **Multimodal Audio Studio**:
  - **Voice Input Transcription** (`POST /api/audio/transcribe`): Record microphone audio and transcribe spoken queries directly into prompts.
  - **Text-to-Speech (TTS)** (`GET /api/audio/tts`): Stream synthesized spoken responses inside chat threads.

---

### 4. Multimodal RAG & Document Library (`/dashboard/docs`)
- **Universal Document Parsing** (`POST /api/documents/upload`, `/upload/stream`):
  - Supports **PDF** (with automatic **Gemini Vision OCR** fallback for scanned documents), **Word** (`.docx`, `.doc`, `.rtf`, `.odt`), **Spreadsheets** (`.xlsx`, `.xls`, `.csv`), **Presentations** (`.pptx`, `.ppt`), **Markdown/Text/Code** (`.md`, `.py`, `.ts`, `.json`, etc.), **Images** (`.png`, `.jpg`, `.webp`, `.gif`, `.svg`), and **ZIP** archives.
- **Pinecone Semantic Vector Search**:
  - Chunks ingested content and indexes Google GenAI embeddings (`models/gemini-embedding-001`) into Pinecone isolated per user/filename for diverse Maximum Marginal Relevance (MMR) retrieval.

---

### 5. Brain Key Vault, Benchmarks & Memory Timeline (`/dashboard/brain`, `/dashboard/memory`)
- **Cloud & Self-Hosted LLM Support**:
  - **Cloud Providers**: Google Gemini (`gemini-2.5-flash`), Anthropic Claude (`claude-sonnet-4`), OpenAI (`gpt-4o`), Groq (`llama-3.3-70b-versatile`), Mistral (`mistral-large-latest`), and Cohere (`command-r-plus`).
  - **Local Endpoints**: Native configuration for Ollama, LM Studio, VLLM, and custom OpenAI-compatible inference URLs.
- **Encrypted Credential Management**: Provider API keys are protected at rest via Fernet symmetric encryption, paired with automatic quota exhaustion fallback, per-provider latency ping & benchmarking (`/api/brain/providers/{id}/benchmark`), and custom system prompts.
- **Memory Timeline (`/dashboard/memory`)**: Stores and surfaces persistent cross-session facts and user research memories (`/api/brain/memories`).

---

### 6. Integrated Workspace Productivity Suite (`/dashboard/*`)
- **Collaborative Email Inbox & AI Co-Pilot (`EmailDashboard`)**: Manage inbox messages and compose context-aware email drafts inside the workspace (`/api/emails`).
- **Interactive Calendar Scheduler (`CalendarDashboard`)**: Plan events with automated reminder notifications synchronized across tasks and logs (`/api/events`).
- **Task Kanban Board (`TaskDashboard`)**: Organize tasks across stages, export task lists (`PDF`, `DOCX`, `XLSX`, `Markdown`), or push tasks directly to Jira (`/api/tasks`).
- **Rich Research Notes (`NotesDashboard`)**: Write, organize, and run inline AI actions (`summarize`, `rewrite`, `expand`) on workspace notes (`/api/notes`).
- **Research Reports & Analytics (`/dashboard/analytics`)**: Generate structured research reports (`PDF`, `DOCX`, `XLSX`, `Markdown`) and publish digests directly to Slack, Microsoft Teams, Notion, Confluence, or Jira (`/api/reports`).

---

### 7. Showcase Landing Platform (`frontend/components/flow/` & `app/(marketing)/`)
- **Interactive Hero Workflow Canvas (`FlowWorkflowShowcase`)**: Switch live between `AI Claim Agent`, `Parallel Merge`, and `PR Security` workflow topologies with glowing emerald trace animations.
- **Complete Dashboard Explorer (`FlowPlatformSuite`) & Architecture Map (`FlowCoreConcept`)**: Interactive shadcn tabs showcasing LangGraph subgraphs, RAG formats, Workspace tools, Cloud/Local models with official brand marks, and runtime security guardrails.
- **Dual Light & Dark Themes**: Native Tailwind v4 + shadcn semantic tokens across every marketing section and dashboard route.

---

### 8. Security, Auth & Sandboxing
- **OAuth2 & JWT Authentication**: Email/password registration and login alongside **Google OAuth2** (`/api/auth/google/*`) and **GitHub OAuth2** (`/api/auth/github/*`) flows.
- **Runtime Protection Middleware**: Prompt injection input scanning & sanitization, SlowAPI rate limiting, SSRF outbound host validation (`validate_public_url`), TrustedHost & CORS enforcement, response compression excluding SSE streams, and graceful in-flight request draining on shutdown.
- **Isolated Developer & Web Tools (`/api/tools/*`)**: AST-safe sandboxed Python code execution (`/execute`), web crawling via Jina Reader / Firecrawl (`/fetch-url`), web search via Tavily / SerpAPI / Brave (`/search`), GitHub repo & issue helpers, and Audit Logs (`/api/audit-logs`).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js `16.1.6`, React `19.2`, TypeScript `5.9`, Tailwind CSS `v4`, shadcn/ui & Radix UI, `@xyflow/react` `v13`, Framer Motion, Lucide Icons, Recharts, `next-themes`, Vitest `v4` |
| **Backend** | Python `3.11+`, FastAPI, Uvicorn, Pydantic v2, LangGraph, `slowapi`, `cryptography` (Fernet), PyJWT, Pytest |
| **Databases & Vector Index** | MongoDB Atlas (Motor async driver), Pinecone Vector Database (`models/gemini-embedding-001`), Redis Cache (optional TTL caching) |
| **AI & Search Ecosystem** | Google Gemini, Anthropic Claude, OpenAI, Groq, Mistral, Cohere, Ollama, LM Studio, VLLM, Jina Reader, Firecrawl, Tavily, Brave Search, SerpAPI |
| **Integrations & Exports** | Slack, Microsoft Teams, Notion, Confluence, Jira, GitHub API, SMTP Email, PDF / DOCX / XLSX / Markdown generation |

---

## Architecture

```mermaid
flowchart TB
    subgraph Client["Next.js 16 Workspace & Landing"]
        UI["Chat Panel · Productivity Suite · shadcn/ui"]
        Studio["Visual Automation Studio (@xyflow/react v13)"]
    end

    subgraph Gateway["FastAPI API Gateway"]
        MW["Rate Limiter · Injection Guard · CORS · Graceful Shutdown"]
        Auth["JWT + Google / GitHub OAuth2"]
        Routes["Chat · Workflows · Docs · Brain Vault · Workspace CRUD · Tools"]
    end

    subgraph Orchestration["AI & Automation Core"]
        LG["LangGraph Supervisor + 6 Subgraphs"]
        Comp["Workflow Compiler + DAG Executor + Cron Scheduler"]
        Sandbox["AST-Safe Python Sandbox + SSRF Guard"]
    end

    subgraph Data["Storage, Cache & Providers"]
        Mongo[(MongoDB Async)]
        Pinecone[(Pinecone Vector Index)]
        Redis[(Redis Cache)]
        LLMs["Cloud & Local LLMs (Gemini, Claude, GPT-4o, Groq, Ollama)"]
    end

    UI -->|HTTPS / SSE| Gateway
    Studio -->|Compile / Execute / Stream| Gateway
    Gateway --> Orchestration
    Orchestration --> Mongo
    Orchestration --> Pinecone
    Gateway --> Redis
    Orchestration --> LLMs
```

---

## Project Structure

```text
trivisionx-ai/
├── backend/
│   ├── src/
│   │   ├── agents/langgraph/       # Supervisor router, 6 subgraphs, nodes & state
│   │   ├── api/routes/             # auth, google/github oauth, chat, workflows, documents,
│   │   │                           # brain, reports, audio, audit, integrations, tools, workspace CRUD
│   │   ├── core/                   # settings, JWT/Fernet security, rate limiter, Redis cache, HTTP SSRF
│   │   ├── database/mongodb/       # async Motor connection, indexes & repositories
│   │   ├── middleware/             # request logging, SSE-aware compression, graceful shutdown
│   │   ├── models/                 # Pydantic request/response schemas
│   │   ├── rag/                    # universal document loaders, OCR, chunker, Pinecone vector store
│   │   ├── services/               # workflow compiler, DAG executor, scheduler, chat, audio, reports
│   │   └── tools/                  # Python AST sandbox, web search/fetch, GitHub tools
│   ├── tests/                      # pytest test suite (DAG compiler, RAG, etc.)
│   ├── pyproject.toml              # ruff, pyright, pytest configuration
│   └── index.py                    # backend entrypoint (http://localhost:8000)
│
├── frontend/
│   ├── app/
│   │   ├── (marketing)/            # Landing page, pricing, docs, features, security, contact
│   │   ├── dashboard/              # App workspace routes (workflows, agent-flow, docs, competitive, memory, analytics)
│   │   ├── demo/                   # Interactive guest workspace preview
│   │   └── login/, signup/, setting/
│   ├── components/
│   │   ├── studio/                 # StudioNode, PacketEdge, WorkflowCanvas, NodeCatalogPanel, NodeInspector, node-icons
│   │   ├── flow/                   # FlowHero, FlowWorkflowShowcase, FlowPlatformSuite, FlowCoreConcept, FlowFeatures, FlowBenefits, FlowFAQ, FlowCTA, BrandLogo
│   │   ├── ui/                     # shadcn/ui & shadcn studio primitives
│   │   ├── AutomationStudio.tsx    # Canvas-first workflow builder & prompt compiler
│   │   ├── ChatPane.jsx            # Minimalist streaming chat & thinking UI
│   │   └── *Dashboard.tsx          # Brain, Email, Calendar, Tasks, Notes, Analytics, Integrations, Competitive
│   ├── lib/                        # API base helper & SSE workflow event stream parser
│   └── __tests__/                  # Vitest + React Testing Library suite
│
├── docs/                           # Architecture design & detailed API reference
├── scripts/dev.js                  # Combined root dev runner (backend + frontend)
└── package.json                    # Root npm/bun workspace scripts
```

---

## API Summary

Full endpoint schemas and SSE payload definitions live in [docs/api/API_REFERENCE.md](docs/api/API_REFERENCE.md) and interactively at `http://localhost:8000/docs`.

| Domain | Endpoints |
|---|---|
| **Auth & OAuth2** | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT/DELETE /api/auth/me`, `/api/auth/google/*`, `/api/auth/github/*` |
| **Chat & Conversations** | `POST /api/chat` (SSE), `GET/POST /api/conversations/`, `GET /api/conversations/{id}/messages`, `DELETE /api/conversations/{id}` |
| **Automation Studio** | `GET /api/workflows/catalog`, `POST /api/workflows/compile`, `GET/POST /api/workflows`, `POST /api/workflows/{id}/run`, `/execute`, `GET /api/workflows/{id}/stream` (SSE), `POST /api/workflows/hooks/{token}`, `/{id}/webhook/rotate` |
| **RAG Documents** | `POST /api/documents/upload`, `/upload/stream`, `GET /api/documents`, `GET /{id}/download`, `DELETE /{id}` |
| **Brain Vault & Memory** | `GET/PUT /api/brain/providers`, `POST /providers/{id}/ping`, `/benchmark`, `GET/POST/PUT/DELETE /api/brain/keys`, `/memories`, `/telemetry` |
| **Audio Studio** | `POST /api/audio/transcribe`, `GET /api/audio/tts` |
| **Workspace Suite** | `/api/tasks` (+ `/export/{excel,pdf,docx,md}`, `/{id}/export/jira`), `/api/events`, `/api/emails`, `/api/notes` (+ `/{id}/ai-action`), `/api/integrations` |
| **Reports, Tools & Audit** | `/api/reports/{generate,history}`, `/{id}/export/{pdf,docx,xlsx}`, `/{id}/publish/{slack,teams,notion,confluence,jira}`, `/api/tools/{execute,fetch-url,search,github/*}`, `/api/audit-logs`, `/api/models/`, `/api/health/` |

---

## Quick Start

### Prerequisites
- **Node.js 20+** (or **Bun 1.0+**)
- **Python 3.11 / 3.12**
- **MongoDB** connection URI & **Pinecone** API key
- At least one LLM provider API key (e.g., `GOOGLE_API_KEY`, `ANTHROPIC_API_KEY`, or `OPENAI_API_KEY`) or a local **Ollama** server

### 1. Environment Templates
Copy the example templates and populate your own local credentials (never commit `.env` files):

```bash
cp backend/.env.example backend/.env
```

In `frontend/.env`, set:
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api
```

### 2. Run Full Stack Together
From the repository root:

```bash
npm run dev
```

- Frontend App: `http://localhost:3000`
- Backend FastAPI Docs: `http://localhost:8000/docs`

### 3. Run Services Separately

**Backend:**
```bash
cd backend
python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python index.py
```

**Frontend:**
```bash
cd frontend
npm install   # or bun install
npm run dev
```

---

## Testing & Quality

```bash
# Backend checks (from backend/)
python -m pytest
uvx ruff check src tests
uvx pyright src tests

# Frontend checks (from frontend/)
npx tsc --noEmit
npm run lint
npx vitest run
```

See [docs/architecture_design.md](docs/architecture_design.md) and [docs/api/API_REFERENCE.md](docs/api/API_REFERENCE.md) for deep architectural and API documentation.
