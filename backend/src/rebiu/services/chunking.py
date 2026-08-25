# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
content_list 结构感知切片：heading_stack、窗口切分、fulltext 偏移映射。
"""

import json
from dataclasses import dataclass
from pathlib import Path


@dataclass
class ChunkDraft:
    sequence: int
    structure_path: str
    char_start: int
    char_end: int
    block_type: str
    page_idx: int | None
    text: str

    @property
    def text_preview(self) -> str:
        return self.text[:256]


@dataclass
class ChunkingResult:
    chunks: list[ChunkDraft]
    fulltext: str


def _flatten_v2_nodes(nodes) -> str:
    """递归提取 MinerU v2 content 树中的文本。"""
    if nodes is None:
        return ""
    if isinstance(nodes, str):
        return nodes
    if isinstance(nodes, list):
        return "".join(_flatten_v2_nodes(item) for item in nodes)
    if isinstance(nodes, dict):
        if "content" in nodes:
            return _flatten_v2_nodes(nodes["content"])
        if "text" in nodes:
            return str(nodes["text"])
    return ""


def _extract_text(block: dict) -> str:
    block_type = block.get("type", "text")
    content = block.get("content")

    if block_type == "title" and isinstance(content, dict):
        return _flatten_v2_nodes(content.get("title_content")).strip()
    if block_type == "paragraph" and isinstance(content, dict):
        return _flatten_v2_nodes(content.get("paragraph_content")).strip()
    if block_type == "table" and isinstance(content, dict):
        html = content.get("html")
        if html:
            return str(html).strip()
        return _flatten_v2_nodes(content.get("table_footnote") or content.get("table_caption")).strip()
    if block_type in {"image", "chart", "figure"} and isinstance(content, dict):
        return _flatten_v2_nodes(content.get("image_caption") or content.get("caption")).strip()
    if isinstance(content, dict):
        for key in ("list_content", "code_content", "equation_content"):
            if key in content:
                text = _flatten_v2_nodes(content[key]).strip()
                if text:
                    return text

    if block_type == "text":
        return str(block.get("text", "")).strip()
    if block_type == "table":
        return str(block.get("table_body") or block.get("text") or "").strip()
    if block_type in {"equation", "code", "list"}:
        return str(block.get("text") or block.get("content") or "").strip()
    if block_type in {"image", "chart"}:
        return str(block.get("caption") or block.get("alt") or "").strip()
    return str(block.get("text") or block.get("content") or "").strip()


def _heading_level(block: dict) -> int | None:
    block_type = block.get("type", "text")
    content = block.get("content")
    if block_type == "title" and isinstance(content, dict):
        level = content.get("level")
        return int(level) if level else 1
    if block_type == "text" and block.get("text_level", 0) > 0:
        return int(block["text_level"])
    return None


def _load_blocks(content_list_path: Path) -> list[dict]:
    data = json.loads(content_list_path.read_text(encoding="utf-8"))
    if isinstance(data, dict) and "pages" in data:
        blocks: list[dict] = []
        for page in data["pages"]:
            page_idx = page.get("page_idx", page.get("page_number"))
            for block in page.get("blocks", page.get("content", [])):
                if isinstance(block, dict):
                    block = {**block, "page_idx": block.get("page_idx", page_idx)}
                    blocks.append(block)
        return blocks
    if isinstance(data, list):
        if data and isinstance(data[0], list):
            blocks: list[dict] = []
            for page_idx, page in enumerate(data):
                for block in page:
                    if isinstance(block, dict):
                        blocks.append({**block, "page_idx": page_idx})
            return blocks
        return [block for block in data if isinstance(block, dict)]
    raise ValueError(f"Unsupported content_list format: {content_list_path}")


def _build_segments(blocks: list[dict]) -> list[tuple[str, str, int | None]]:
    """返回 (structure_path, text, page_idx) 列表。"""
    heading_stack: list[str] = []
    segments: list[tuple[str, str, int | None]] = []

    for block in blocks:
        block_type = block.get("type", "text")
        text = _extract_text(block)
        if not text:
            continue
        page_idx = block.get("page_idx")

        heading_level = _heading_level(block)
        if heading_level is not None:
            while len(heading_stack) >= heading_level:
                heading_stack.pop()
            heading_stack.append(text)
            continue

        structure_path = ">".join(heading_stack) if heading_stack else "ROOT"
        segments.append((structure_path, text, page_idx if isinstance(page_idx, int) else None))

    return segments


def _window_text(
    text: str,
    *,
    chunk_size: int,
    chunk_overlap: int,
) -> list[tuple[int, int, str]]:
    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")
    if not text:
        return []
    if len(text) <= chunk_size:
        return [(0, len(text), text)]

    windows: list[tuple[int, int, str]] = []
    step = max(chunk_size - chunk_overlap, 1)
    start = 0
    while start < len(text):
        end = min(start + chunk_size, len(text))
        windows.append((start, end, text[start:end]))
        if end >= len(text):
            break
        start += step
    return windows


def chunk_content_list(
    content_list_path: Path,
    *,
    chunk_size: int = 512,
    chunk_overlap: int = 64,
) -> ChunkingResult:
    """从 MinerU content_list 生成切片与 fulltext。"""
    segments = _build_segments(_load_blocks(content_list_path))
    fulltext_parts: list[str] = []
    segment_ranges: list[tuple[str, str, int | None, int, int]] = []

    cursor = 0
    for structure_path, text, page_idx in segments:
        if fulltext_parts:
            fulltext_parts.append("\n\n")
            cursor += 2
        start = cursor
        fulltext_parts.append(text)
        cursor += len(text)
        segment_ranges.append((structure_path, text, page_idx, start, cursor))

    fulltext = "".join(fulltext_parts)
    chunks: list[ChunkDraft] = []
    sequence = 0

    for structure_path, text, page_idx, seg_start, _seg_end in segment_ranges:
        block_type = "table" if "|" in text and "\n" in text else "text"
        for rel_start, rel_end, window in _window_text(
            text, chunk_size=chunk_size, chunk_overlap=chunk_overlap
        ):
            char_start = seg_start + rel_start
            char_end = seg_start + rel_end
            chunks.append(
                ChunkDraft(
                    sequence=sequence,
                    structure_path=structure_path,
                    char_start=char_start,
                    char_end=char_end,
                    block_type=block_type,
                    page_idx=page_idx,
                    text=window,
                )
            )
            sequence += 1

    return ChunkingResult(chunks=chunks, fulltext=fulltext)


def write_fulltext(fulltext_path: Path, fulltext: str) -> None:
    fulltext_path.parent.mkdir(parents=True, exist_ok=True)
    fulltext_path.write_text(fulltext, encoding="utf-8")
