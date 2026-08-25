# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""本地文件系统 Blob 存储。"""

from pathlib import Path

from rebiu.config import Settings
from rebiu.services.storage_layout import StorageLayout, resolve_storage_layout


class LocalFsStorage:
    """raw/ 与 parsed/ 路径读写。"""

    def __init__(self, layout: StorageLayout) -> None:
        self._layout = layout

    @property
    def layout(self) -> StorageLayout:
        return self._layout

    @classmethod
    def from_settings(cls, settings: Settings) -> "LocalFsStorage":
        """测试与无 SystemConfig 上下文时使用 DATA_DIR。"""
        return cls(StorageLayout(root=settings.data_path))

    async def write_raw(self, kb_id: str, doc_id: str, filename: str, data: bytes) -> Path:
        dest_dir = self._layout.raw_root / kb_id / doc_id
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest = dest_dir / filename
        dest.write_bytes(data)
        return dest

    async def read_bytes(self, path: Path) -> bytes:
        return path.read_bytes()

    async def ensure_parsed_dir(self, kb_id: str, doc_id: str) -> Path:
        dest = self._layout.parsed_root / kb_id / doc_id
        dest.mkdir(parents=True, exist_ok=True)
        return dest
