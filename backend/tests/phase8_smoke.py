"""Phase 8 smoke: full quickstart regression (Scenarios 1–6 coverage)."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PYTHON = sys.executable

PHASE_SCRIPTS = [
    "backend/tests/phase2_smoke.py",
    "backend/tests/phase3_smoke.py",
    "backend/tests/phase4_smoke.py",
    "backend/tests/phase5_smoke.py",
    "backend/tests/phase6_smoke.py",
    "backend/tests/phase7_smoke.py",
]

PYTEST_TARGETS = [
    "backend/tests/test_rerank_config_schema.py",
    "backend/tests/test_rerank_adapters.py",
]

# quickstart Scenario mapping (for verify-log narrative)
SCENARIO_COVERAGE = {
    1: "phase2/4 + test_rerank_config_schema (vendor union, legacy 422)",
    2: "phase6 + test_rerank_config_schema (KB/request override 422)",
    3: "phase7 (zhipu 129 fail-closed)",
    4: "test_rerank_adapters pytest",
    5: "frontend Settings vendor/custom fields (static; manual UI per quickstart)",
    6: "phase4 (no RERANK_* env fallback)",
}


def _run(script_or_args: list[str]) -> None:
    result = subprocess.run(
        [PYTHON, *script_or_args],
        cwd=ROOT,
        check=False,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        label = " ".join(script_or_args)
        raise RuntimeError(
            f"failed {label}\nstdout:\n{result.stdout}\nstderr:\n{result.stderr}"
        )


def main() -> None:
    for rel in PHASE_SCRIPTS:
        _run([rel])
    _run(["-m", "pytest", *PYTEST_TARGETS, "-q"])
    for num, desc in SCENARIO_COVERAGE.items():
        print(f"scenario_{num}_ok: {desc}")
    print("PHASE8_OK")


if __name__ == "__main__":
    main()
