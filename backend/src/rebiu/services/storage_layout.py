# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""文件存储路径布局：SystemConfig.storage_root 为业务数据根，与 DATA_DIR（库文件）分离。"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from rebiu.config import Settings
from rebiu.db.models import SystemConfig


@dataclass(frozen=True)
class StorageLayout:
    """raw / parsed / preview_cache 均位于同一 storage_root 下。"""

    root: Path

    @property
    def raw_root(self) -> Path:
        return self.root / "raw"

    @property
    def parsed_root(self) -> Path:
        return self.root / "parsed"

    @property
    def preview_cache_root(self) -> Path:
        return self.root / "preview_cache"

    def ensure_dirs(self) -> None:
        for path in (self.raw_root, self.parsed_root, self.preview_cache_root):
            path.mkdir(parents=True, exist_ok=True)


def resolve_storage_root(system_config: SystemConfig, settings: Settings) -> Path:
    """
    业务文件根目录：优先 SystemConfig.storage_root；空则回退 DATA_DIR。
    SQLite 仍使用 settings.database_url，不受此字段影响。
    """
    configured = (system_config.storage_root or "").strip()
    if configured:
        return Path(configured).expanduser().resolve()
    return settings.data_path


def resolve_storage_layout(system_config: SystemConfig, settings: Settings) -> StorageLayout:
    return StorageLayout(root=resolve_storage_root(system_config, settings))
