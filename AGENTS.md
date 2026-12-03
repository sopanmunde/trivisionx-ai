# TriVisionX AI — Agent Guide

Enterprise AI research-automation platform: **Next.js 16 / React 19** frontend, **FastAPI + LangGraph** backend, **MongoDB** (Motor), **Pinecone** RAG, **Redis** cache, Google/GitHub OAuth, JWT.

## Repository layout

- `backend/src/` — FastAPI app (routers in `api/routes/`, business logic in `services/`, LangGraph in `agents/langgraph/`, RAG in `rag/`, Mongo repos in `database/mongodb/repositories/`).
- `backend/tests/` — pytest suite (`test_workflow_dag.py`, `test_rag.py`, etc.).
- `backend/index.py` — backend entrypoint (`python index.py`).
- `frontend/app/` — Next.js App Router (`(marketing)`, `dashboard`, `demo`, `login`, `signup`, `setting`).
- `frontend/components/` — UI; `frontend/lib/api.ts` — API client; `frontend/__tests__/` — Vitest tests.
- `scripts/dev.js` — root dev runner (`npm run dev`).

## Environment (Windows)

- Python **3.12** virtualenv at `backend/.venv` (activate: `backend\.venv\Scripts\Activate.ps1`).
- Node **v26**, `uv`/`uvx` **0.11**, Docker, `gh`, git are installed.
- Frontend deps are in `frontend/node_modules`; Bun may also be used.
- **PowerShell execution policy blocks `npm.ps1`/`npx.ps1`.** Use `npm.cmd`/`npx.cmd`, or run once in a normal shell:
  `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`
- Env files: `backend/.env`, `frontend/.env` (see the `.env.example` files). Never commit or print secret values.

## Commands

Backend (run from `backend/` with the venv active):

```powershell
python index.py                 # start API (FastAPI docs at http://localhost:8000/docs)
python -m pytest                # run backend tests
python -m pytest tests/test_workflow_dag.py -q
uvx ruff check src tests        # lint
uvx ruff format src tests       # format
uvx pyright src tests           # type check (pyproject config)
```

Frontend (run from `frontend/`):

```powershell
npm.cmd run dev                # next dev
npm.cmd run build              # production build
npm.cmd run lint               # eslint
npx.cmd tsc --noEmit           # type check
npx.cmd vitest run             # unit tests
```

Root:

```powershell
npm.cmd run dev                # starts backend + frontend via scripts/dev.js
```

Run `lint` + `tsc --noEmit` (frontend) and `ruff` + `pytest` (backend) after changes. Do not add a new test framework; use existing pytest/Vitest.

## Conventions

- Backend: Pydantic models for all I/O; async Mongo via existing repositories; keep secrets behind Fernet-encrypted Brain keys; validate outbound URLs with existing `validate_public_url` (SSRF-safe).
- LangGraph graphs live in `agents/langgraph/graphs/`; reuse existing nodes/state instead of duplicating logic.
- Frontend: TypeScript for new files, shadcn/Radix primitives already installed, Tailwind v4. Use `frontend/lib/api.ts` for API calls and the existing SSE patterns for streaming.
- Match surrounding code style. Do not add comments unless asked. Do not commit unless explicitly requested.

## OpenCode tooling in this repo

- Config: `opencode.json` (MCP + LSP + permissions). Skills: `.opencode/skills/*`.
- Enabled MCPs need no secrets: `context7`, `filesystem`, `sequential-thinking`, `memory`, `git`, `fetch`, `time`, `chrome-devtools` (plus global `playwright`).
- Secret/OAuth MCPs are present but `enabled: false`: `github`, `mongodb`, `postgres`, `brave-search`, `langsmith`, `n8n`, `terraform`, `kubernetes`, `aws-docs`, `semgrep`, `sentry`, `notion`, `linear`, `vercel`, `figma`, `huggingface`, `postman`. To enable, set env vars (e.g. `GITHUB_TOKEN`, `MONGODB_URL`, `POSTMAN_API_KEY`) and flip `enabled` to `true`; restart OpenCode.
- LSPs: built-ins (typescript, eslint, yaml, bash, terraform) plus custom pyright, ruff, tailwindcss, json, css, html, dockerfile, sql.
- First startup after enabling new MCPs downloads packages via `npx`/`uvx` and may be slow.

## Safety

- Never read or echo secret files (`.env`, keys, tokens). Never commit secrets.
- Destructive commands (force push, hard reset, prune, DB restore/drop, production deploy) require explicit approval — the config asks before them.
