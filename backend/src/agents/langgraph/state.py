"""
src/agents/langgraph/state.py — Shared agent state definition
=============================================================
This TypedDict is passed through every node in the LangGraph workflow.

Agent pipeline (matches image workflow):
  Research Agent → Retrieval Agent → Citation Agent → Summary Agent → Report Agent
  (planner_node) → (retriever_node) → (citation_node) → (summarizer_node) → (report_node)
"""
from typing import Annotated, Any

from langchain_core.messages import BaseMessage
from typing_extensions import TypedDict

from langgraph.graph.message import add_messages


class AgentState(TypedDict, total=False):
    """
    Shared state passed between all LangGraph nodes.
    All fields must have sensible defaults — nodes only update fields they own.
    """

    query: str
    conversation_id: str | None
    user_id: str | None
    filename: str | None
    report_mode: bool
    mode: str
    workflow_type: str

    selected_llm_provider: str
    selected_llm_model: str
    requires_context: bool

    history: list[dict[str, str]]
    messages: Annotated[list[BaseMessage], add_messages]

    plan: list[str]

    retrieved_docs: list[dict[str, Any]]

    citations: list[dict[str, Any]]

    long_term_memory: str
    summary: str

    generated_code: str
    code_review: str
    test_results: str

    # Coding agent execution & self-correction
    execution_output: str
    execution_errors: str
    retry_count: int

    # Tool call audit log (list of {tool, input, output, timestamp})
    tool_calls_log: list[dict[str, Any]]

    analysis_results: str
    visualization_data: dict[str, Any]

    final_output: str
    quality_score: dict[str, Any]

    # Supervisor agent auto-routing decision
    supervisor_decision: dict[str, Any]

    terminate: bool
    errors: list[str]
    current_node: str
    is_voice: bool
    vector_latency_ms: float
    active_features: dict[str, Any]
