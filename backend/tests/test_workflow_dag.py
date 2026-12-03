"""
tests/test_workflow_dag.py — Unit tests for Expression Resolver, Compiler & DAG Executor
=======================================================================================
"""
import asyncio
import pytest

from services.expression_resolver import resolve_value, evaluate_condition
from services.workflow_compiler import compile_prompt_to_workflow
from services.dag_executor import run_dag_workflow


def test_expression_resolver_basic_and_node_lookup():
    ctx = {
        "$json": {"summary": "Urgent alert", "count": 3},
        "$node": {
            "n2": {"json": {"title": "Auth PR", "priority": "high", "items": [{"id": "bug-1"}]}},
        },
        "$vars": {"env": "prod"},
    }
    assert resolve_value('{{ $json.summary }}', ctx) == "Urgent alert"
    assert resolve_value('Ticket: {{ $node["n2"].json.title }} ({{ $node["n2"].json.items[0].id }})', ctx) == "Ticket: Auth PR (bug-1)"
    assert resolve_value('{{ $vars.env }}', ctx) == "prod"
    assert resolve_value({"nested": "{{ $node['n2'].json.priority }}"}, ctx) == {"nested": "high"}


def test_condition_evaluator():
    assert evaluate_condition("high", "equals", "HIGH") is True
    assert evaluate_condition("critical database outage", "contains", "outage") is True
    assert evaluate_condition(95, "gt", 80) is True
    assert evaluate_condition(10, "lt", 5) is False
    assert evaluate_condition("", "is_empty", "") is True


@pytest.mark.asyncio
async def test_single_prompt_compiler_fallback_dag():
    compiled = await compile_prompt_to_workflow(
        prompt="Every morning at 8am check GitHub pull request diffs, classify urgent bugs, create a Jira ticket if high priority, and notify Slack.",
        provider="google",
        user_integrations={"slack": {"enabled": True}, "jira": {"enabled": False}},
        active_providers=set(),
        user_keys={},
    )
    assert len(compiled.nodes) >= 3
    assert len(compiled.edges) >= 2
    assert any(n.category == "trigger" for n in compiled.nodes)
    assert any(n.type == "jira_create_issue" for n in compiled.nodes)
    assert any(n.type == "slack_webhook" for n in compiled.nodes)
    # Credentials report accurately reflects enabled vs unconfigured integrations
    creds = {c.key: c.configured for c in compiled.required_credentials}
    assert creds.get("slack") is True
    assert creds.get("jira") is False


@pytest.mark.asyncio
async def test_dag_executor_branch_routing_skips_inactive_branch():
    workflow = {
        "id": "wf_test_1",
        "title": "Branch Routing Test",
        "query_prompt": "Check priority",
        "model_provider": "google",
        "nodes": [
            {"id": "n1", "type": "manual_trigger", "label": "Start", "category": "trigger", "config": {}},
            {"id": "n2", "type": "if_condition", "label": "Priority Check", "category": "logic", "config": {"left": "{{ $json.priority }}", "operator": "equals", "right": "high"}},
            {"id": "n3", "type": "delay_wait", "label": "Urgent Path", "category": "logic", "config": {"seconds": 0}},
            {"id": "n4", "type": "delay_wait", "label": "Normal Path", "category": "logic", "config": {"seconds": 0}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3", "source_handle": "true"},
            {"id": "e3", "source": "n2", "target": "n4", "source_handle": "false"},
        ],
    }

    log_doc = await run_dag_workflow(workflow, trigger_source="manual", payload={"priority": "high"})
    assert log_doc["status"] == "success"
    snaps = {s["node_id"]: s["status"] for s in log_doc["node_snapshots"]}
    assert snaps["n1"] == "success"
    assert snaps["n2"] == "success"
    assert snaps["n3"] == "success"
    assert snaps["n4"] == "skipped"
