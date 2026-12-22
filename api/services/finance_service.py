import json
import subprocess
from pathlib import Path
from typing import Any


PROJECT_ROOT = Path(__file__).resolve().parents[2]

TAX_ENGINE_DIR = PROJECT_ROOT / "tax-engine"

BRIDGE_FILE = "src/api-bridge.ts"


def _run_engine(
    command: str,
    *arguments: str,
) -> Any:
    """
    Execute Person C's TypeScript financial engine
    and return its JSON output.
    """

    process = subprocess.run(
        [
            "npx.cmd",
            "tsx",
            BRIDGE_FILE,
            command,
            *arguments,
        ],
        cwd=str(TAX_ENGINE_DIR),
        capture_output=True,
        text=True,
        check=False,
    )

    if process.returncode != 0:
        error = process.stderr.strip()

        raise RuntimeError(
            error
            or "Financial engine execution failed."
        )

    output = process.stdout.strip()

    if not output:
        raise RuntimeError(
            "Financial engine returned no output."
        )

    try:
        return json.loads(output)

    except json.JSONDecodeError as exc:
        raise RuntimeError(
            "Financial engine returned invalid JSON."
        ) from exc


def get_summary():
    return _run_engine(
        "summary"
    )


def get_transactions():
    return _run_engine(
        "transactions"
    )


def get_forecast():
    return _run_engine(
        "forecast"
    )


def get_deductions():
    return _run_engine(
        "deductions"
    )


def get_expense_breakdown():
    return _run_engine(
        "expense-breakdown"
    )


def calculate_tax(
    annual_income: float,
):
    return _run_engine(
        "tax",
        str(annual_income),
    )