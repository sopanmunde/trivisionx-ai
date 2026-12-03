---
name: testing-automation
description: Use when adding or fixing tests: pytest for backend/tests or Vitest for frontend/__tests__; includes mocking LLM, MongoDB, Pinecone, external HTTP, async tests, and covering DAG/SSE behavior.
---

# Testing Automation

Use the existing frameworks — **pytest** (backend) and **Vitest** (frontend). Do not introduce Jest/Mocha.

## Backend (pytest)
- Tests in `backend/tests/`, configured in `backend/pyproject.toml` (`testpaths=tests`, `-v --tb=short`).
- Async tests use `pytest-asyncio`.
- Mock external services: LLM calls, Pinecone, HTTP (`httpx`/`requests`), email/Slack. Never hit real APIs in tests.
- Use fixtures in `backend/tests/conftest.py`; isolate state per test.

```powershell
python -m pytest
python -m pytest tests/test_workflow_dag.py -q
python -m pytest -k "dag or resolver"
```

## Frontend (Vitest)
- Tests in `frontend/__tests__/*.test.ts(x)` using Testing Library + jsdom.
- Render components, assert on accessible roles/text; mock `frontend/lib/api.ts` and `fetch`.
- Test logic (utils, reducers, guards) over snapshots.

```powershell
npx.cmd vitest run
npx.cmd vitest run __tests__/dashboard.test.tsx
```

## What to cover
- DAG topological execution, expression resolution, retry/error branches.
- SSRF validation for URL nodes and webhooks.
- Auth (JWT invalid/expired) and ownership scoping.
- SSE event ordering and cleanup.

## Rules
- Tests must be deterministic (no real time/network); freeze or inject time.
- One behavior per test; arrange/act/assert.
- A bug fix ships with a regression test.
