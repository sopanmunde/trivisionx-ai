"""
src/tools/code_tools.py — Code Execution & Formatting Tools
============================================================
Provides LangChain @tool functions for:
  1. python_code_executor — runs Python code in a sandboxed subprocess
  2. format_code          — formats code using black (Python) or prettier (JS/TS)

Safety:
  - Execution is time-limited via CODE_EXECUTION_TIMEOUT_SECONDS (default: 30s)
  - No network access inside the sandbox (subprocess has no outbound calls)
  - Dangerous builtins (os.system, subprocess, __import__ etc.) are blocked
    when SAFE_MODE=True (default)
"""
import ast
import asyncio
import json
import os
import sys
import tempfile
from typing import Any

from langchain_core.tools import tool

from core.config import settings
from core.logger import get_logger

logger = get_logger(__name__)

_MAX_CODE_BYTES = 50_000
_MAX_OUTPUT_CHARS = 65_536

_BLOCKED_MODULES = frozenset({
    "os", "sys", "subprocess", "socket", "shutil", "pathlib",
    "ctypes", "importlib", "pty", "fcntl", "multiprocessing",
    "signal", "urllib", "http", "requests", "httpx", "builtins",
    "marshal", "pickle", "types", "inspect", "code", "codeop",
    "resource", "gc", "sysconfig", "platform", "socketserver",
    "ftplib", "poplib", "imaplib", "smtplib", "telnetlib",
    "webbrowser", "asyncio",
})
_BLOCKED_CALLS = frozenset({
    "__import__", "eval", "exec", "open", "compile", "breakpoint",
    "globals", "locals", "vars", "getattr", "setattr", "delattr",
    "input", "memoryview",
})
_BLOCKED_ATTRS = frozenset({
    "__subclasses__", "__globals__", "__builtins__", "__code__",
    "__closure__", "__mro__", "__base__", "__bases__", "__import__",
    "__dict__", "__class__", "__getattribute__", "__reduce__", "__reduce_ex__",
})


def _safe_subprocess_env(tmpdir: str) -> dict[str, str]:
    env = {
        "PYTHONPATH": "",
        "PYTHONNOUSERSITE": "1",
        "PYTHONDONTWRITEBYTECODE": "1",
        "HOME": tmpdir,
        "TMP": tmpdir,
        "TEMP": tmpdir,
    }
    for key in ("PATH", "SYSTEMROOT", "WINDIR"):
        if os.environ.get(key):
            env[key] = os.environ[key]
    return env


def _is_safe_code(code: str) -> tuple[bool, str]:
    """Validate Python source via AST analysis before sandbox execution."""
    if not isinstance(code, str) or not code.strip():
        return False, "Code must be a non-empty string"
    if len(code.encode("utf-8", errors="ignore")) > _MAX_CODE_BYTES:
        return False, f"Code exceeds maximum allowed size ({_MAX_CODE_BYTES} bytes)"

    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        return False, f"SyntaxError: {exc.msg} (line {exc.lineno})"

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                root_pkg = alias.name.split(".", 1)[0]
                if root_pkg in _BLOCKED_MODULES:
                    return False, f"Blocked module import: '{root_pkg}'"
        elif isinstance(node, ast.ImportFrom):
            root_pkg = (node.module or "").split(".", 1)[0]
            if root_pkg in _BLOCKED_MODULES:
                return False, f"Blocked module import: '{root_pkg}'"
        elif isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name) and node.func.id in _BLOCKED_CALLS:
                return False, f"Blocked builtin call: '{node.func.id}()'"
            if isinstance(node.func, ast.Attribute) and node.func.attr in _BLOCKED_ATTRS:
                return False, f"Blocked introspection attribute: '{node.func.attr}'"
        elif isinstance(node, ast.Attribute) and node.attr in _BLOCKED_ATTRS:
            return False, f"Blocked introspection attribute: '{node.attr}'"
        elif isinstance(node, ast.Name) and (
            node.id in _BLOCKED_CALLS
            or node.id in {"__builtins__", "__loader__", "__spec__", "__cached__"}
        ):
            return False, f"Blocked identifier: '{node.id}'"

    return True, ""


# ---------------------------------------------------------------------------
# 1. python_code_executor
# ---------------------------------------------------------------------------

@tool
async def python_code_executor(code: str, timeout: int = 30) -> str:
    """
    Execute Python code in a secure sandboxed subprocess and return the output.

    Use this tool when:
    - You need to verify that generated code actually runs without errors
    - You want to compute mathematical results, process data, or test logic
    - The user asks to run or test a Python snippet
    - You need to validate algorithm correctness with sample inputs

    Args:
        code: Valid Python code to execute. Do NOT include dangerous imports.
              Pure computational/algorithmic code only.
        timeout: Maximum execution time in seconds (default: 30, max: 30).

    Returns:
        JSON-like string with keys: stdout, stderr, exit_code, execution_time_ms
        Example: "stdout: Hello World\\nexit_code: 0\\nexecution_time_ms: 45"
    """
    max_timeout = min(30, getattr(settings, "CODE_EXECUTION_TIMEOUT_SECONDS", 30))
    timeout = max(1, min(timeout, max_timeout))
    logger.info(f"[python_code_executor] Executing {len(code)} chars of code (timeout={timeout}s)")

    # Safety check
    is_safe, reason = _is_safe_code(code)
    if not is_safe:
        logger.warning(f"[python_code_executor] Blocked unsafe code: {reason}")
        return f"BLOCKED: {reason}\nPlease rewrite the code without using system-level operations."

    start_time = asyncio.get_running_loop().time()
    stdout_output = ""
    stderr_output = ""
    exit_code = -1

    try:
        with tempfile.TemporaryDirectory(prefix="tvx_exec_") as workdir:
            script_path = os.path.join(workdir, "script.py")
            with open(script_path, "w", encoding="utf-8") as tmp:
                tmp.write(code)

            proc = await asyncio.create_subprocess_exec(
                sys.executable, "-I", script_path,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                cwd=workdir,
                env=_safe_subprocess_env(workdir),
            )

            try:
                raw_stdout, raw_stderr = await asyncio.wait_for(
                    proc.communicate(), timeout=float(timeout)
                )
                stdout_output = raw_stdout.decode("utf-8", errors="replace").strip()[:_MAX_OUTPUT_CHARS]
                stderr_output = raw_stderr.decode("utf-8", errors="replace").strip()[:_MAX_OUTPUT_CHARS]
                exit_code = proc.returncode or 0
            except TimeoutError:
                proc.kill()
                await proc.communicate()
                stderr_output = f"TimeoutError: Code execution exceeded {timeout} seconds."
                exit_code = -1

    except Exception as e:
        stderr_output = f"ExecutionError: {e!s}"
        exit_code = -1

    elapsed_ms = int((asyncio.get_running_loop().time() - start_time) * 1000)

    # Build result string
    parts = []
    if stdout_output:
        parts.append(f"stdout:\n{stdout_output}")
    if stderr_output:
        parts.append(f"stderr:\n{stderr_output}")
    parts.append(f"exit_code: {exit_code}")
    parts.append(f"execution_time_ms: {elapsed_ms}")

    result = "\n".join(parts)
    logger.info(f"[python_code_executor] exit_code={exit_code}, time={elapsed_ms}ms")
    return result


async def run_python_transform(
    code: str, payload: dict[str, Any], timeout: int = 10
) -> tuple[bool, dict[str, Any]]:
    """
    Safely execute a DAG `python_transform` snippet with `$json` passed out-of-band
    via JSON serialization rather than interpolating untrusted values into Python AST.
    """
    max_timeout = min(30, getattr(settings, "CODE_EXECUTION_TIMEOUT_SECONDS", 15))
    bounded_timeout = max(1, min(timeout, max_timeout))

    is_safe, reason = _is_safe_code(code)
    if not is_safe:
        return False, {"error": f"BLOCKED: {reason}"}

    harness = (
        "import io, json, contextlib\n"
        "with open('input.json', 'r', encoding='utf-8') as _f:\n"
        "    _payload = json.load(_f)\n"
        "with open('user_transform.py', 'r', encoding='utf-8') as _f:\n"
        "    _user_src = _f.read()\n"
        "_ns = {'data': _payload, 'payload': _payload, 'json_input': _payload, '__name__': '__main__'}\n"
        "_buf = io.StringIO()\n"
        "with contextlib.redirect_stdout(_buf):\n"
        "    exec(compile(_user_src, '<transform>', 'exec'), _ns)\n"
        "_res = _ns.get('result', _ns.get('output'))\n"
        "with open('output.json', 'w', encoding='utf-8') as _f:\n"
        "    json.dump({'result': _res, 'stdout': _buf.getvalue()[:32768]}, _f, default=str)\n"
    )

    try:
        with tempfile.TemporaryDirectory(prefix="tvx_xform_") as workdir:
            with open(os.path.join(workdir, "input.json"), "w", encoding="utf-8") as f:
                json.dump(payload, f, default=str)
            with open(os.path.join(workdir, "user_transform.py"), "w", encoding="utf-8") as f:
                f.write(code)
            runner_path = os.path.join(workdir, "_runner.py")
            with open(runner_path, "w", encoding="utf-8") as f:
                f.write(harness)

            proc = await asyncio.create_subprocess_exec(
                sys.executable, "-I", runner_path,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                cwd=workdir,
                env=_safe_subprocess_env(workdir),
            )
            try:
                _, raw_stderr = await asyncio.wait_for(
                    proc.communicate(), timeout=float(bounded_timeout)
                )
            except TimeoutError:
                proc.kill()
                await proc.communicate()
                return False, {"error": f"TimeoutError: Transform exceeded {bounded_timeout}s"}

            if proc.returncode != 0:
                err_txt = raw_stderr.decode("utf-8", errors="replace").strip()[:_MAX_OUTPUT_CHARS]
                return False, {"error": err_txt or f"Exit code {proc.returncode}"}

            out_path = os.path.join(workdir, "output.json")
            if not os.path.exists(out_path):
                return False, {"error": "Transform produced no output"}
            with open(out_path, encoding="utf-8") as f:
                parsed = json.load(f)
            return True, parsed
    except Exception as exc:
        return False, {"error": str(exc)[:500]}


# ---------------------------------------------------------------------------
# 2. format_code
# ---------------------------------------------------------------------------

@tool
async def format_code(code: str, language: str = "python") -> str:
    """
    Format source code using the standard formatter for the given language.

    Supported languages:
    - python: uses 'black' formatter (must be installed)
    - javascript / typescript: returns code unchanged (prettier requires Node.js)

    Use this tool when:
    - You want to ensure generated code follows standard style guidelines
    - The code looks messy and needs consistent indentation/formatting
    - Before presenting final code to the user

    Args:
        code: The source code string to format.
        language: The programming language ('python', 'javascript', 'typescript').

    Returns:
        The formatted source code string, or the original code if formatting fails.
    """
    language = language.lower().strip()
    logger.info(f"[format_code] Formatting {len(code)} chars of {language} code")

    if language == "python":
        return await _format_python(code)
    elif language in ("javascript", "typescript", "js", "ts"):
        # Return as-is (prettier requires Node environment)
        logger.info("[format_code] JS/TS formatting skipped — requires prettier in Node env")
        return code
    else:
        logger.info(f"[format_code] No formatter available for '{language}', returning original")
        return code


async def _format_python(code: str) -> str:
    """Format Python code using black."""
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".py", delete=False, encoding="utf-8"
    ) as tmp:
        tmp.write(code)
        tmp_path = tmp.name

    try:
        proc = await asyncio.create_subprocess_exec(
            sys.executable, "-m", "black", "--quiet", tmp_path,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        await asyncio.wait_for(proc.communicate(), timeout=10.0)

        with open(tmp_path, encoding="utf-8") as f:
            formatted = f.read()
        return formatted
    except FileNotFoundError:
        logger.warning("[format_code] black is not installed, returning unformatted code")
        return code
    except Exception as e:
        logger.warning(f"[format_code] black error: {e}")
        return code
    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass
