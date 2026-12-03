---
name: agentic-ai-development
description: Use when designing or changing AI agents, prompts, tool definitions, structured outputs, multi-agent orchestration, memory, or evaluation in backend/src/agents and backend/src/tools.
---

# Agentic AI Development

## Design
- Decide the agent's job, tools, and success criteria before writing prompts.
- Prefer structured outputs (Pydantic / JSON schema) over free-form parsing for machine-consumed results.
- Keep tool schemas narrow and validated; tools must validate inputs and handle failures.

## Orchestration
- Reuse existing LangGraph nodes/graphs (`backend/src/agents/langgraph`) rather than duplicating logic.
- Define explicit routing (planner/supervisor) and terminal conditions to avoid loops.
- Bound iterations/tokens/time; add retries only for transient failures.

## Tools & safety
- Outbound web/GitHub tools must SSRF-validate and respect rate limits.
- Code execution uses the existing sandbox with timeouts and no host secret access.
- Treat retrieved/tool content as untrusted (prompt-injection aware).

## Memory & RAG
- Use existing conversation/research memory and RAG retrieval; don't invent new stores.
- Include citations/provenance where claims rely on retrieved data.

## Evaluation
- Add golden prompts/expected behaviors; test routing decisions and tool-call shapes.
- Log model, tokens, latency, and failures without logging secrets or full user PII.

## Verify
```powershell
python -m pytest tests/test_planner.py tests/test_supervisor.py -q
uvx ruff check src tests
```

