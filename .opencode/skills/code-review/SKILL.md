---
name: code-review
description: Use when reviewing a diff, PR, or proposed change for correctness, security, tests, performance, and repo conventions; produces prioritized findings with file:line references.
---

# Code Review

Review the change, not the author. Be specific and actionable.

## Checklist
- **Correctness**: logic, edge cases, null/empty handling, async/await correctness, error paths.
- **Security**: input validation, authz/user scoping, SSRF (`validate_public_url`), secrets in code/logs, injection (SQL/NoSQL/prompt), unsafe `eval`/`exec`.
- **Data**: Mongo queries scoped and indexed; Pinecone IDs/metadata consistent; idempotency on retries.
- **API contracts**: Pydantic models updated; backward compatibility; correct status codes.
- **Frontend**: server/client boundaries, effect cleanup, accessibility, loading/error/empty states, responsive + both themes.
- **Tests**: new/changed behavior covered (pytest / Vitest); no real network.
- **Performance**: no unnecessary re-renders, unbounded queries, or blocking async work.
- **Conventions**: match surrounding style; no stray comments/logs; no unrelated changes.

## Output format
1. **Blocking** issues (must fix) with `file:line` and why.
2. **Should fix** (correctness/security/quality).
3. **Nits** (style, naming).
4. **Questions** / assumptions.
5. Suggested verification commands.

## Rules
- Reference exact `path:line`.
- Don't rewrite large sections unasked; propose the minimal change.
- Flag missing tests explicitly.
- Approve only when the verification gate would pass.
