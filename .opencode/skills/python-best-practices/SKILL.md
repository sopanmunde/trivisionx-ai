---
name: python-best-practices
description: Use when writing Python 3.12 for the backend: typing, async, imports, error handling, logging, and keeping ruff + pyright clean.
---

# Python Best Practices

## Typing
- Annotate public functions (pyright `typeCheckingMode = standard`; ruff `ANN` enabled).
- Use `from __future__ import annotations` if forward refs get awkward.
- Prefer `X | None` unions; use `TypedDict`/dataclasses/Pydantic for structured data.

## Async
- `async def` for I/O; never block the loop with sync DB/file/network calls.
- Use `asyncio.gather` for independent awaits; bound concurrency with semaphores.
- Await everything; do not fire-and-forget coroutines without tracking tasks.

## Imports & style
- Ruff config in `backend/pyproject.toml`: line length 88, double quotes, import sorting (`I`).
- Remove unused imports; keep imports at module top (no function-local imports unless avoiding cycles).

## Errors & logging
- Catch specific exceptions; no bare `except:`. Re-raise or wrap with context.
- Log with the shared logger; include identifiers, never secrets/tokens/keys.
- Fail fast on misconfiguration at startup.

## Security (ruff `S`)
- No `eval`/`exec` on untrusted input; no `subprocess` with `shell=True` on user data.
- Use `secrets` for tokens, `hashlib`/`bcrypt` for hashing.

## Verify
```powershell
uvx ruff check src tests
uvx ruff format --check src tests
uvx pyright src tests
python -m pytest
```
