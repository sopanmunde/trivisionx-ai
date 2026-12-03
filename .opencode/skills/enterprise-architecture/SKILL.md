---
name: enterprise-architecture
description: Use when designing or reviewing TriVisionX full-stack architecture, adding a feature that spans Next.js frontend, FastAPI backend, MongoDB, Pinecone, or Redis, or deciding service boundaries, data flow, auth, and deployment.
---

# Enterprise Architecture (TriVisionX)

## System shape
- **Frontend**: Next.js 16 App Router (`frontend/app`), React 19, Tailwind v4, shadcn/Radix. Talks to backend via `frontend/lib/api.ts` and SSE.
- **Backend**: FastAPI (`backend/src/api/routes`), business logic in `backend/src/services`, LangGraph agents in `backend/src/agents/langgraph`, RAG in `backend/src/rag`.
- **Data**: MongoDB (Motor) for app state, Pinecone for vectors, Redis for cache. Secrets (LLM provider keys) are Fernet-encrypted Brain keys.
- **Auth**: JWT + Google/GitHub OAuth. Verify JWT on every protected route.

## Decision checklist
1. Which layer owns the logic? Routes stay thin; put logic in `services/`, persistence in `database/mongodb/repositories/`.
2. New I/O must be a Pydantic model (`backend/src/schemas/` or `models/`).
3. Reuse existing repositories, `llm_factory`, `validate_public_url`, and SSE helpers before adding new ones.
4. Prefer a new graph/node in `agents/langgraph` over duplicating agent logic in services.
5. Outbound network calls must be SSRF-validated and time-bounded with explicit timeouts.
6. Any new secret must be stored encrypted, never in code, logs, or the repo.

## When adding a feature
- Write the schema first, then repository, service, route, then frontend client + UI.
- Add pytest coverage for backend logic and a Vitest test for non-trivial frontend logic.
- Update `AGENTS.md` only if commands or conventions change.

## Anti-patterns
- Duplicating an existing graph instead of extending its nodes/state.
- Coupling UI components directly to Mongo/Pinecone; go through the API client.
- Blocking the event loop with sync I/O inside async routes.
