# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""纯文本文档解析：跳过 MinerU，使用 Chonkie 高质量分块。"""

import json
from pathlib import Path
from typing import Any

from rebiu.services.chonkie_chunking import chunk_plain_text_file_content
from rebiu.services.chunking import ChunkingResult, write_fulltext


def parse_plain_text_file(
    raw_path: Path,
    *,
    parsed_dir: Path,
    chunk_size: int,
    chunk_overlap: int,
    embedding_config: dict[str, Any],
) -> tuple[Path, Path, ChunkingResult]:
    """
    读取 .txt/.md，Chonkie 分块并写入 parsed 产物。

    - .md：结构递归 + overlap
    - .txt：SemanticChunker（系统 embedding）+ overlap
    """
    parsed_dir.mkdir(parents=True, exist_ok=True)
    text = raw_path.read_text(encoding="utf-8")
    result = chunk_plain_text_file_content(
        filename=raw_path.name,
        text=text,
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        embedding_config=embedding_config,
    )

    content_list_path = parsed_dir / "content_list.json"
    content_list_path.write_text(
        json.dumps([{"type": "text", "text": text, "page_idx": 0}], ensure_ascii=False),
        encoding="utf-8",
    )
    fulltext_path = parsed_dir / "fulltext.txt"
    write_fulltext(fulltext_path, result.fulltext)
    return content_list_path, fulltext_path, result
