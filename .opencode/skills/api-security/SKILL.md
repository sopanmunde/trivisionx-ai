---
name: api-security
description: Use when hardening APIs: input validation, SSRF protection, rate limiting, prompt-injection defense, CORS, authorization, secret handling, and dependency safety.
---

# API Security

## Input & output
- Validate all input with Pydantic models and constraints; reject unknown/oversized payloads.
- Never trust client-supplied `user_id`, roles, URLs, or file paths.
- Return minimal errors; don't leak internals, stack traces, or secrets.

## SSRF (critical)
- Any outbound fetch must go through the existing `validate_public_url` (blocks localhost/private ranges/metadata IPs).
- Re-validate after redirects; set timeouts and response-size caps.

## Rate limiting
- Use the existing slowapi limiter (`backend/src/core/limiter.py`) on auth, LLM, upload, and webhook endpoints.
- Key by verified user or IP; avoid in-memory-only limits in multi-instance deploys.

## Prompt injection
- The prompt-injection guard middleware exists; do not bypass it.
- Treat retrieved documents/web content as untrusted; separate instructions from data.

## Secrets
- LLM/provider keys live as Fernet-encrypted Brain keys; decrypt only in-process, never return them to the client.
- Never log secrets; keep `.env` out of git and config.

## AuthZ
- Verify JWT, then authorize resource ownership (user_id scoping) on every read/write.
- Webhooks use signed/tokenized URLs; validate the token and method.

## Verify
```powershell
python -m pytest tests/test_security_fixes.py -q
uvx ruff check src tests
```
