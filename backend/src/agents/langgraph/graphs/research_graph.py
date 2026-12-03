"""
src/agents/langgraph/graphs/research_graph.py
Deep research workflow (Planner → Retriever → Citation → Summarizer → Reporter)
"""
from langgraph.graph import END, StateGraph

from agents.langgraph.nodes.citation_node import citation_node
from agents.langgraph.nodes.planner_node import planner_node
from agents.langgraph.nodes.report_node import report_node
from agents.langgraph.nodes.retriever_node import retriever_node
from agents.langgraph.nodes.summarizer_node import summarizer_node
from agents.langgraph.nodes.voice_preprocessing_node import voice_preprocessing_node
from agents.langgraph.nodes.web_research_node import web_research_node
from agents.langgraph.state import AgentState
from core.logger import get_logger

logger = get_logger(__name__)

def _should_retrieve(state: AgentState) -> str:
    if state.get("terminate"):
        return "end"
    plan = state.get("plan", [])
    return "retriever" if plan else "summarizer"

def build_research_graph() -> StateGraph:
    workflow = StateGraph(AgentState)

    workflow.add_node("voice_preprocessor", voice_preprocessing_node)
    workflow.add_node("planner", planner_node)
    workflow.add_node("retriever", retriever_node)
    workflow.add_node("web_researcher", web_research_node)
    workflow.add_node("citation", citation_node)
    workflow.add_node("summarizer", summarizer_node)
    workflow.add_node("reporter", report_node)

    workflow.set_entry_point("voice_preprocessor")

    workflow.add_edge("voice_preprocessor", "planner")

    workflow.add_conditional_edges(
        "planner",
        _should_retrieve,
        {
            "end": END,
            "retriever": "retriever",
            "summarizer": "summarizer",
        },
    )

    workflow.add_edge("retriever", "web_researcher")
    workflow.add_edge("web_researcher", "citation")
    workflow.add_edge("citation", "summarizer")
    workflow.add_edge("summarizer", "reporter")
    workflow.add_edge("reporter", END)

    return workflow.compile()
