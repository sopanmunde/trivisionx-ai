---
name: production-debugging
description: Use when diagnosing runtime errors, tracebacks, SSE stream issues, timeouts, or failures in MongoDB/Pinecone/Redis/LLM calls, or reproducing bugs from logs in a production-like setup.
---

# Production Debugging

## Method
1. Reproduce with the smallest input; capture the exact error and stack trace.
2. Isolate the layer: route → service → repository → external (Mongo/Pinecone/Redis/LLM/HTTP).
3. Check assumptions with logs, `print`/debugger locally, and targeted pytest.
4. Fix the root cause, then add a regression test.

## Where to look
- Backend logs: the shared logger (`core/logger.py`) and runtime stdout. Look for request IDs and timeouts.
- Startup/config: `backend/src/main.py`, `core/config.py`, `.env` presence.
- SSE/streaming: `streaming/__init__.py`, `services/chat_service.py`, `api/routes/chat_routes.py` — check disconnect/cleanup and chunk framing.
- Data: repository queries scoped by `user_id`; missing indexes causing slow queries.

## Common causes
- Blocking sync call inside async code (event loop stalls/timeouts).
- Missing/expired env keys (LLM, Pinecone, Mongo) → auth errors.
- SSRF validator rejecting a legitimate URL (and vice-versa).
- Unbounded `find()` or large payloads → memory/latency.
- SSE stream not flushed or not closed on cancel.

## Safety
- Reproduce against a non-production database; never run destructive DB ops without approval.
- Redact secrets/PII in logs and bug reports.
- Use timeouts + circuit-breaker semantics for external calls; fail gracefully.

## Verify
```powershell
python -m pytest -q
uvx pyright src tests
```
