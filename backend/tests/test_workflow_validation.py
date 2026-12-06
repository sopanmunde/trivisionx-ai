"""
tests/test_workflow_validation.py — Strict DAG Validation & Rejection Tests
=========================================================================
Covers structural validation (triggers, types, edges, cycles), config
requirements, cron/timezone handling, and executor rejection of invalid graphs.
"""
import pytest

from services.dag_executor import run_dag_workflow
from services.workflow_validation import validate_workflow_graph


def _codes(issues):
    return {issue["code"] for issue in issues}


def _valid_graph():
    return (
        [
            {
                "id": "n1",
                "type": "manual_trigger",
                "label": "Start",
                "category": "trigger",
                "config": {},
            },
            {
                "id": "n2",
                "type": "http_request",
                "label": "Call API",
                "category": "integration",
                "config": {"url": "https://example.com/hook"},
            },
        ],
        [{"id": "e1", "source": "n1", "target": "n2"}],
    )


def test_valid_graph_has_no_issues():
    nodes, edges = _valid_graph()
    assert validate_workflow_graph(nodes, edges) == []


def test_missing_trigger_is_rejected():
    nodes, _edges = _valid_graph()
    issues = validate_workflow_graph(nodes[1:], [])
    assert "missing_trigger" in _codes(issues)


def test_unsupported_node_type_is_rejected():
    nodes, edges = _valid_graph()
    nodes[1]["type"] = "not_a_real_node"
    issues = validate_workflow_graph(nodes, edges)
    assert "unsupported_node_type" in _codes(issues)


def test_duplicate_node_id_is_rejected():
    nodes, edges = _valid_graph()
    nodes.append({**nodes[1], "type": "delay_wait", "config": {}})
    issues = validate_workflow_graph(nodes, edges)
    assert "duplicate_node_id" in _codes(issues)


def test_unknown_edge_target_is_rejected():
    nodes, _ = _valid_graph()
    issues = validate_workflow_graph(
        nodes, [{"id": "e1", "source": "n1", "target": "missing"}]
    )
    assert "unknown_edge_target" in _codes(issues)


def test_cycle_is_detected():
    nodes = [
        {"id": "n1", "type": "manual_trigger", "category": "trigger", "config": {}},
        {"id": "n2", "type": "delay_wait", "category": "logic", "config": {}},
        {"id": "n3", "type": "delay_wait", "category": "logic", "config": {}},
    ]
    edges = [
        {"id": "e1", "source": "n1", "target": "n2"},
        {"id": "e2", "source": "n2", "target": "n3"},
        {"id": "e3", "source": "n3", "target": "n2"},
    ]
    issues = validate_workflow_graph(nodes, edges)
    assert "cycle_detected" in _codes(issues)


def test_invalid_handle_is_rejected():
    nodes, edges = _valid_graph()
    edges[0]["target_handle"] = "not_a_port"
    issues = validate_workflow_graph(nodes, edges)
    assert "invalid_target_handle" in _codes(issues)


def test_invalid_cron_expression_is_rejected():
    nodes = [
        {
            "id": "n1",
            "type": "cron_schedule",
            "category": "trigger",
            "config": {"cron_expression": "not a cron"},
        }
    ]
    issues = validate_workflow_graph(nodes, [])
    assert "invalid_cron" in _codes(issues)


def test_invalid_timezone_is_rejected():
    nodes = [
        {
            "id": "n1",
            "type": "cron_schedule",
            "category": "trigger",
            "config": {"cron_expression": "0 9 * * *", "timezone": "Mars/Olympus"},
        }
    ]
    issues = validate_workflow_graph(nodes, [])
    assert "invalid_timezone" in _codes(issues)


@pytest.mark.parametrize(
    ("node_type", "config"),
    [
        ("http_request", {}),
        ("gmail_send", {}),
        ("python_transform", {}),
        ("cron_schedule", {}),
    ],
)
def test_required_config_is_enforced(node_type, config):
    nodes = [
        {"id": "n1", "type": "manual_trigger", "category": "trigger", "config": {}},
        {"id": "n2", "type": node_type, "category": "logic", "config": config},
    ]
    edges = [{"id": "e1", "source": "n1", "target": "n2"}]
    issues = validate_workflow_graph(nodes, edges)
    assert "missing_config" in _codes(issues)


def test_empty_graph_is_rejected():
    issues = validate_workflow_graph([], [])
    assert "empty_graph" in _codes(issues)


def test_step_limit_is_enforced():
    nodes = [
        {"id": f"n{i}", "type": "delay_wait", "category": "logic", "config": {}}
        for i in range(201)
    ]
    issues = validate_workflow_graph(nodes, [])
    assert "too_many_nodes" in _codes(issues)


@pytest.mark.asyncio
async def test_executor_rejects_cyclic_graph():
    workflow = {
        "id": "wf_cycle",
        "title": "Cycle",
        "query_prompt": "test",
        "nodes": [
            {"id": "n1", "type": "manual_trigger", "category": "trigger", "config": {}},
            {"id": "n2", "type": "delay_wait", "category": "logic", "config": {}},
            {"id": "n3", "type": "delay_wait", "category": "logic", "config": {}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
            {"id": "e3", "source": "n3", "target": "n2"},
        ],
    }
    log_doc = await run_dag_workflow(workflow, trigger_source="manual", payload={})
    assert log_doc["status"] == "failed"
    assert "cycle" in log_doc["error"].lower()
