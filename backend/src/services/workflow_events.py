"""
src/services/workflow_events.py — Shared Workflow Execution Event Contract
=========================================================================
Canonical SSE event names and terminal-state helpers used by the DAG executor,
REST routes, and the Automation Studio frontend.
"""

RUN_STARTED = "run_started"
RUN_COMPLETED = "run_completed"
RUN_FAILED = "run_failed"
RUN_CANCELLED = "run_cancelled"
RUN_PAUSED_APPROVAL = "run_paused_approval"

NODE_STARTED = "node_started"
NODE_COMPLETED = "node_completed"
NODE_FAILED = "node_failed"
NODE_SKIPPED = "node_skipped"
APPROVAL_REQUIRED = "approval_required"

TERMINAL_EVENTS = frozenset({
    RUN_COMPLETED,
    RUN_FAILED,
    RUN_CANCELLED,
    RUN_PAUSED_APPROVAL,
})

STATUS_RUNNING = "running"
STATUS_SUCCESS = "success"
STATUS_FAILED = "failed"
STATUS_SKIPPED = "skipped"
STATUS_CANCELLED = "cancelled"
STATUS_PAUSED_APPROVAL = "paused_approval"
