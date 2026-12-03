---
name: langgraph-development
description: Use when editing LangGraph graphs, nodes, state, edges, routing, or subgraphs in backend/src/agents/langgraph: add a node, change conditional edges, update state schema, or keep graphs testable.
---

# LangGraph Development

## Structure
- Graphs in `backend/src/agents/langgraph/graphs/` (`research`, `coding`, `competitive`, `data_analysis`, `summary`, `technical`), nodes in `.../nodes/`, shared state in `.../state.py`.
- Register/build graphs via `graphs/factory.py`; don't hardcode graph selection in routes.

## State
- Extend the typed state in `state.py`; keep keys explicit and serializable.
- Nodes return partial state updates (dicts), not the whole state.
- Include `messages`/context and citation fields consistently across nodes.

## Nodes
- One responsibility per node; keep pure transforms pure and side effects isolated.
- Handle missing inputs gracefully; raise typed errors for fatal conditions.
- Reuse existing nodes (`planner_node`, `retriever_node`, `citation_node`, `summarizer_node`, `report_node`, `code_*`, `data_analysis`, `memory_retrieval`) instead of copy-paste.

## Edges & routing
- Use conditional edges for branching; always define a default/fallback path.
- Ensure the graph terminates (no unbounded cycles); cap loops.
- Compile once and reuse the compiled graph.

## Testability
- Unit-test nodes with mocked LLM/tools; integration-test graph routing with fake state.
- Keep `test_workflow_dag.py`, `test_planner.py`, `test_supervisor.py` green.

## Verify
```powershell
python -m pytest tests/test_workflow_dag.py tests/test_planner.py tests/test_supervisor.py -q
uvx ruff check src tests
uvx pyright src tests
```
