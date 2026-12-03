---
name: fastapi-development
description: Use when adding or changing FastAPI routes, dependencies, Pydantic request/response models, async handlers, background tasks, SSE endpoints, or app wiring in backend/src.
---

# FastAPI Development

## Structure
- Routers in `backend/src/api/routes/`, registered in `backend/src/main.py`.
- Business logic in `backend/src/services/`; routes stay thin (validate → call service → return model).
- Pydantic models for every request/response body; use `Field` for constraints.

## Async correctness
- Use `async def` for I/O and await Motor/Pinecone/httpx calls.
- Never call blocking libraries in async paths; offload with `run_in_threadpool` or `asyncio.to_thread`.
- Set explicit timeouts on outbound HTTP (`httpx`), vector, and DB calls.

## Auth & deps
- Protected routes depend on the existing JWT auth dependency; never read tokens from query strings.
- Scope data by `user_id` from the verified token.

## Streaming
- SSE endpoints yield `data: {json}\n\n` events and set `text/event-stream`; always handle client disconnect.

## Errors
- Raise `HTTPException` with correct status codes; avoid leaking stack traces or secrets.
- Log with the existing logger (`backend/src/core/logger.py`), including correlation context.

## Verify
```powershell
python -m pytest
uvx ruff check src tests
uvx ruff format src tests
uvx pyright src tests
```
Add a test in `backend/tests/` for new endpoints/services.
