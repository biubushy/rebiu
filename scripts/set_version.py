#!/usr/bin/env python3
# Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
"""同步仓库内全部项目版本号（后端 + 前端 + README badge）。

权威来源：backend/src/rebiu/__init__.py 的 __version__。

同步目标：
  - backend/src/rebiu/__init__.py
  - backend/pyproject.toml
  - frontend/package.json
  - frontend/package-lock.json（根 version 与 packages[""].version）
  - README.md / README.en.md（Version badge）

用法（仓库根目录）：
  python scripts/set_version.py 0.2.0
  python scripts/set_version.py --check
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEMVER = re.compile(
    r"^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)"
    r"(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)"
    r"(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?"
    r"(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$"
)

INIT_PY = ROOT / "backend" / "src" / "rebiu" / "__init__.py"
PYPROJECT = ROOT / "backend" / "pyproject.toml"
PACKAGE_JSON = ROOT / "frontend" / "package.json"
PACKAGE_LOCK = ROOT / "frontend" / "package-lock.json"
README_ZH = ROOT / "README.md"
README_EN = ROOT / "README.en.md"

VERSION_BADGE = re.compile(
    r"(\[!\[Version\]\(https://img\.shields\.io/badge/Version-)"
    r".+?"
    r"(-blue\.svg\)\])"
)


def die(message: str) -> None:
    print(message, file=sys.stderr)
    raise SystemExit(1)


def read_text(path: Path) -> str:
    return path.read_bytes().decode("utf-8")


def read_init_version() -> str:
    text = read_text(INIT_PY)
    match = re.search(r'^__version__\s*=\s*"([^"]+)"\s*$', text, re.MULTILINE)
    if not match:
        die(f"cannot find __version__ in {INIT_PY.relative_to(ROOT)}")
    return match.group(1)


def replace_once(path: Path, pattern: str, replacement: str, flags: int = 0) -> str:
    text = read_text(path)
    updated, count = re.subn(pattern, replacement, text, count=1, flags=flags)
    if count != 1:
        die(f"{path.relative_to(ROOT)}: expected 1 match for {pattern!r}, got {count}")
    return updated


def write_if_changed(path: Path, content: str) -> bool:
    encoded = content.encode("utf-8")
    if path.read_bytes() == encoded:
        return False
    path.write_bytes(encoded)
    return True


def update_backend_version(version: str) -> list[str]:
    changed: list[str] = []

    init_text = replace_once(
        INIT_PY,
        r'^(__version__\s*=\s*")[^"]+(")',
        rf"\g<1>{version}\g<2>",
        flags=re.MULTILINE,
    )
    if write_if_changed(INIT_PY, init_text):
        changed.append(str(INIT_PY.relative_to(ROOT)))

    pyproject_text = replace_once(
        PYPROJECT,
        r'(?m)^(version\s*=\s*")[^"]+(")',
        rf"\g<1>{version}\g<2>",
    )
    if write_if_changed(PYPROJECT, pyproject_text):
        changed.append(str(PYPROJECT.relative_to(ROOT)))

    return changed


def update_frontend_package_json(version: str) -> list[str]:
    data = json.loads(read_text(PACKAGE_JSON))
    if data.get("version") == version:
        return []
    data["version"] = version
    text = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    if write_if_changed(PACKAGE_JSON, text):
        return [str(PACKAGE_JSON.relative_to(ROOT))]
    return []


def update_frontend_package_lock(version: str) -> list[str]:
    lock_text = read_text(PACKAGE_LOCK)
    lock_text, n1 = re.subn(
        r'^(\s*"version"\s*:\s*")[^"]+("\s*,\s*\n\s*"lockfileVersion")',
        rf"\g<1>{version}\g<2>",
        lock_text,
        count=1,
        flags=re.MULTILINE,
    )
    lock_text, n2 = re.subn(
        r'(""\s*:\s*\{\s*"name"\s*:\s*"rebiu-frontend"\s*,\s*"version"\s*:\s*")[^"]+(")',
        rf"\g<1>{version}\g<2>",
        lock_text,
        count=1,
    )
    if n1 != 1 or n2 != 1:
        die(
            f"{PACKAGE_LOCK.relative_to(ROOT)}: expected lock root versions, got {n1} + {n2}"
        )
    if write_if_changed(PACKAGE_LOCK, lock_text):
        return [str(PACKAGE_LOCK.relative_to(ROOT))]
    return []


def update_readme_badges(version: str) -> list[str]:
    changed: list[str] = []
    for readme in (README_ZH, README_EN):
        text = read_text(readme)
        updated, count = VERSION_BADGE.subn(rf"\g<1>{version}\g<2>", text, count=1)
        if count != 1:
            die(f"{readme.relative_to(ROOT)}: expected 1 Version badge, got {count}")
        if write_if_changed(readme, updated):
            changed.append(str(readme.relative_to(ROOT)))
    return changed


def apply_version(version: str) -> list[str]:
    changed: list[str] = []
    changed.extend(update_backend_version(version))
    changed.extend(update_frontend_package_json(version))
    changed.extend(update_frontend_package_lock(version))
    changed.extend(update_readme_badges(version))
    return changed


def collect_versions() -> dict[str, str]:
    pkg = json.loads(read_text(PACKAGE_JSON))
    lock = json.loads(read_text(PACKAGE_LOCK))
    pyproject = read_text(PYPROJECT)
    py_match = re.search(r'(?m)^version\s*=\s*"([^"]+)"\s*$', pyproject)
    zh = read_text(README_ZH)
    en = read_text(README_EN)
    zh_badge = re.search(r"badge/Version-(.+?)-blue\.svg", zh)
    en_badge = re.search(r"badge/Version-(.+?)-blue\.svg", en)
    lock_root = lock.get("packages", {}).get("", {})
    return {
        "backend/src/rebiu/__init__.py": read_init_version(),
        "backend/pyproject.toml": py_match.group(1) if py_match else "",
        "frontend/package.json": str(pkg.get("version", "")),
        "frontend/package-lock.json": str(lock.get("version", "")),
        "frontend/package-lock.json#packages['']": str(lock_root.get("version", "")),
        "README.md": zh_badge.group(1) if zh_badge else "",
        "README.en.md": en_badge.group(1) if en_badge else "",
    }


def check_in_sync() -> int:
    versions = collect_versions()
    unique = set(versions.values())
    if len(unique) == 1 and "" not in unique:
        print(f"ok: {next(iter(unique))}")
        for path, value in versions.items():
            print(f"  {path}: {value}")
        return 0
    print("version mismatch:", file=sys.stderr)
    for path, value in versions.items():
        print(f"  {path}: {value or '(missing)'}", file=sys.stderr)
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync rebiu version across the repository.")
    parser.add_argument("version", nargs="?", help="SemVer string, e.g. 0.2.0")
    parser.add_argument(
        "--check",
        action="store_true",
        help="verify all version locations match (no write)",
    )
    args = parser.parse_args()

    if args.check and args.version:
        die("use either VERSION or --check, not both")
    if args.check:
        return check_in_sync()
    if not args.version:
        die("usage: python scripts/set_version.py <semver> | --check")
    if not SEMVER.match(args.version):
        die(f"invalid semver: {args.version}")

    changed = apply_version(args.version)
    if changed:
        print(f"updated to {args.version}:")
        for path in changed:
            print(f"  {path}")
    else:
        print(f"already {args.version}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
