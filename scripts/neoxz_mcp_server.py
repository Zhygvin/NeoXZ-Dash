"""NEOXZ Python MCP Server (official MCP Python SDK v2 — `MCPServer`).

Launch with uv (recommended for local hosts / Claude Desktop / IDEs):
    uv run --with "mcp[cli]" mcp run /app/applet/scripts/neoxz_mcp_server.py

Direct launch when `mcp[cli]` is already installed (no `uv` required):
    mcp run /app/applet/scripts/neoxz_mcp_server.py

Explicit transport variants:
    mcp run --transport stdio /app/applet/scripts/neoxz_mcp_server.py
    mcp run --transport streamable-http /app/applet/scripts/neoxz_mcp_server.py
"""

from __future__ import annotations

import importlib.metadata
import os
import platform
import shutil
from pathlib import Path

from mcp.server import MCPServer

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_GCP_PROJECT = "neoxz-core-alpha-v16-pro"

# Exported as `mcp` so `mcp run <file>` auto-discovers it.
mcp = MCPServer("neoxz-python-mcp")


def _active_gcp_project() -> str:
    return (
        os.environ.get("GOOGLE_CLOUD_PROJECT")
        or os.environ.get("CLOUDSDK_CORE_PROJECT")
        or DEFAULT_GCP_PROJECT
    )


def _env_example_keys() -> list[str]:
    env_example = WORKSPACE_ROOT / ".env.example"
    if not env_example.is_file():
        return []
    keys: list[str] = []
    for raw_line in env_example.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        keys.append(line.split("=", 1)[0].strip())
    return keys


@mcp.tool(
    name="neoxz_runtime_status",
    description=(
        "Return verified runtime telemetry for this NEOXZ Python MCP node: Python version, "
        "installed mcp SDK version, active GCP project, CLI availability (uv, gcloud), "
        "and boolean presence flags for API keys (never exposes secret values)."
    ),
)
def neoxz_runtime_status() -> dict[str, object]:
    mcp_version = importlib.metadata.version("mcp")
    return {
        "server": "neoxz-python-mcp",
        "workspaceRoot": str(WORKSPACE_ROOT),
        "pythonVersion": platform.python_version(),
        "mcpSdkVersion": mcp_version,
        "gcpProject": _active_gcp_project(),
        "gcpLocation": os.environ.get("GOOGLE_CLOUD_LOCATION", "global"),
        "genaiUseEnterprise": os.environ.get("GOOGLE_GENAI_USE_ENTERPRISE", "True"),
        "cliAvailable": {
            "uv": shutil.which("uv") is not None,
            "gcloud": shutil.which("gcloud") is not None,
            "mcp": shutil.which("mcp") is not None,
        },
        "envConfigured": {
            "GOOGLE_CLOUD_PROJECT": bool(os.environ.get("GOOGLE_CLOUD_PROJECT")),
            "CLOUDSDK_CORE_PROJECT": bool(os.environ.get("CLOUDSDK_CORE_PROJECT")),
            "DEVELOPERKNOWLEDGE_API_KEY": bool(os.environ.get("DEVELOPERKNOWLEDGE_API_KEY")),
            "GEMINI_API_KEY": bool(os.environ.get("GEMINI_API_KEY")),
        },
    }


@mcp.tool(
    name="list_neoxz_env_template_keys",
    description=(
        "List uncommented environment variable names declared in .env.example "
        "(names only — never returns values or secrets)."
    ),
)
def list_neoxz_env_template_keys() -> dict[str, object]:
    keys = _env_example_keys()
    return {
        "file": ".env.example",
        "count": len(keys),
        "keys": keys,
    }


@mcp.resource(
    "neoxz://mcp/cli-launch-guide",
    name="NEOXZ Python MCP CLI Launch Guide",
    description="Verified uv + mcp[cli] v2.4.1 launch commands, transport options, and MCPServer notes.",
    mime_type="text/markdown",
)
def cli_launch_guide() -> str:
    return (
        "# NEOXZ Python MCP Server — `uv` & `mcp[cli]` Launch Guide\n\n"
        f"**Server Script:** `{Path(__file__).resolve()}`\n"
        f"**MCP SDK:** `mcp=={importlib.metadata.version('mcp')}` (`MCPServer`)\n"
        f"**Active GCP Project:** `{_active_gcp_project()}`\n\n"
        "## Launch with `uv` (ephemeral isolated environment)\n"
        "```bash\n"
        f'uv run --with "mcp[cli]" mcp run {Path(__file__).resolve()}\n'
        "```\n\n"
        "## Launch directly (when `mcp[cli]` is pre-installed)\n"
        "```bash\n"
        f"mcp run {Path(__file__).resolve()}\n"
        f"mcp run --transport streamable-http {Path(__file__).resolve()}\n"
        "```\n\n"
        "## SDK v2 Note\n"
        "`mcp>=2` replaced the legacy bundled `mcp.server.fastmcp.FastMCP` path with "
        "`from mcp.server import MCPServer`. `mcp run` auto-discovers global variables named "
        "`mcp`, `server`, or `app` that are instances of `MCPServer`.\n"
    )


if __name__ == "__main__":
    mcp.run()
