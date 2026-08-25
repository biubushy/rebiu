"""Phase 8 smoke: full quickstart regression (Scenarios 1–8 coverage)."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PYTHON = sys.executable

PHASE_SCRIPTS = [
    "backend/tests/embedding_phase2_smoke.py",
    "backend/tests/embedding_phase3_smoke.py",
    "backend/tests/embedding_phase4_smoke.py",
    "backend/tests/embedding_phase5_smoke.py",
    "backend/tests/embedding_phase6_smoke.py",
    "backend/tests/embedding_phase7_smoke.py",
]

PYTEST_TARGETS = [
    "backend/tests/test_embedding_config_schema.py",
    "backend/tests/test_embedding_adapters.py",
]

SCENARIO_COVERAGE = {
    1: "phase2/4 + test_embedding_config_schema (vendor union, legacy 422)",
    2: "phase6 + test_embedding_config_schema (KB/request override 422)",
    3: "phase3 + test_embedding_adapters (purpose query/document)",
    4: "phase7 + test_embedding_adapters (zhipu batch split)",
    5: "phase4 (no EMBEDDING_* env fallback)",
    6: "test_embedding_adapters pytest",
    7: "frontend Settings vendor/custom fields (static; manual UI per quickstart)",
    8: "phase7 + test_embedding_config_schema (VL model 422)",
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
