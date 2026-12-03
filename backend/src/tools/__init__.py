"""
src/tools/__init__.py — Tool registry for TriVisionX LangGraph agents
=====================================================================
Exports all LangChain @tool functions grouped by category.

Tool Categories:
  - web_tools   : web_search, fetch_webpage_content
  - code_tools  : python_code_executor, format_code
  - file_tools  : read_file, write_file, list_directory, apply_git_diff
  - rag_tools   : search_knowledge_base, query_user_workspace
  - github_tools: get_repo_context, create_github_issue, post_pr_comment
"""

from tools.code_tools import format_code, python_code_executor
from tools.file_tools import (
    apply_git_diff,
    list_workspace_directory,
    read_workspace_file,
    write_workspace_file,
)
from tools.github_tools import create_github_issue, get_repo_context, post_pr_comment
from tools.rag_tools import query_user_workspace, search_knowledge_base
from tools.web_tools import fetch_webpage_content, web_search

# All available tools (bind these to LLM via llm.bind_tools(ALL_TOOLS))
ALL_TOOLS = [
    web_search,
    fetch_webpage_content,
    python_code_executor,
    format_code,
    read_workspace_file,
    write_workspace_file,
    list_workspace_directory,
    apply_git_diff,
    search_knowledge_base,
    query_user_workspace,
    get_repo_context,
    create_github_issue,
    post_pr_comment,
]

# Coding-specific tools (bound to coding agent nodes)
CODING_TOOLS = [
    python_code_executor,
    format_code,
    read_workspace_file,
    write_workspace_file,
    list_workspace_directory,
    apply_git_diff,
    get_repo_context,
    create_github_issue,
]

# Research-specific tools
RESEARCH_TOOLS = [
    web_search,
    fetch_webpage_content,
    search_knowledge_base,
    query_user_workspace,
]

__all__ = [
    "ALL_TOOLS",
    "CODING_TOOLS",
    "RESEARCH_TOOLS",
    "apply_git_diff",
    "create_github_issue",
    "fetch_webpage_content",
    "format_code",
    "get_repo_context",
    "list_workspace_directory",
    "post_pr_comment",
    "python_code_executor",
    "query_user_workspace",
    "read_workspace_file",
    "search_knowledge_base",
    "web_search",
    "write_workspace_file",
]
