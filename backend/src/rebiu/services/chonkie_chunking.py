# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
.md / .txt 高质量分块：Chonkie 结构递归（Markdown）与语义分块（纯文本）。
"""

from __future__ import annotations

import re
from typing import Any

from chonkie import OverlapRefinery, Pipeline, RecursiveChunker, SemanticChunker

from rebiu.providers.embedding.chonkie_adapter import build_chonkie_embeddings
from rebiu.services.chunking import ChunkDraft, ChunkingResult
from rebiu.services.upload_types import file_extension

# 质量优先：语义边界阈值与 skip-window 合并（非成本敏感场景）
SEMANTIC_THRESHOLD = 0.7
SEMANTIC_SIMILARITY_WINDOW = 3
SEMANTIC_SKIP_WINDOW = 1


def _overlap_ratio(chunk_size: int, chunk_overlap: int) -> float:
    if chunk_size <= 0 or chunk_overlap <= 0:
        return 0.0
    return min(chunk_overlap / chunk_size, 0.5)


def _structure_path_from_text(text: str) -> str:
    stack: list[str] = []
    for line in text.splitlines():
        match = re.match(r"^(#{1,6})\s+(.+)$", line.strip())
        if not match:
            continue
        level = len(match.group(1))
        title = match.group(2).strip()
        while len(stack) >= level:
            stack.pop()
        stack.append(title)
    return ">".join(stack) if stack else "ROOT"


def _block_type(text: str) -> str:
    if "|" in text and "\n" in text:
        return "table"
    if "```" in text:
        return "code"
    return "text"


def _chonkie_to_result(chunks: list[Any], fulltext: str) -> ChunkingResult:
    drafts: list[ChunkDraft] = []
    for chunk in chunks:
        text = str(chunk.text)
        stripped = text.strip()
        if not stripped:
            continue
        drafts.append(
            ChunkDraft(
                sequence=len(drafts),
                structure_path=_structure_path_from_text(text),
                char_start=int(chunk.start_index),
                char_end=int(chunk.end_index),
                block_type=_block_type(text),
                page_idx=0,
                text=text,
            )
        )
    return ChunkingResult(chunks=drafts, fulltext=fulltext)


def _apply_overlap(chunks: list[Any], *, chunk_size: int, chunk_overlap: int) -> list[Any]:
    ratio = _overlap_ratio(chunk_size, chunk_overlap)
    if ratio <= 0 or not chunks:
        return chunks
    refinery = OverlapRefinery(
        tokenizer="character",
        context_size=ratio,
        method="suffix",
        merge=True,
    )
    return refinery(chunks)


def chunk_markdown_text(
    text: str,
    *,
    chunk_size: int,
    chunk_overlap: int,
) -> ChunkingResult:
    """Markdown：结构递归分块 + overlap，保留标题/代码块边界。"""
    if not text.strip():
        return ChunkingResult(chunks=[], fulltext=text)

    pipeline = (
        Pipeline()
        .process_with("markdown")
        .chunk_with("recursive", chunk_size=chunk_size, recipe="markdown")
    )
    ratio = _overlap_ratio(chunk_size, chunk_overlap)
    if ratio > 0:
        pipeline = pipeline.refine_with(
            "overlap",
            context_size=ratio,
            method="suffix",
            merge=True,
        )

    document = pipeline.run(text)
    return _chonkie_to_result(list(document.chunks), text)


def chunk_plain_text_semantic(
    text: str,
    *,
    chunk_size: int,
    chunk_overlap: int,
    embedding_config: dict[str, Any],
) -> ChunkingResult:
    """纯文本：SemanticChunker（系统 embedding）+ overlap。"""
    if not text.strip():
        return ChunkingResult(chunks=[], fulltext=text)

    embeddings = build_chonkie_embeddings(embedding_config)
    chunker = SemanticChunker(
        embedding_model=embeddings,
        threshold=SEMANTIC_THRESHOLD,
        chunk_size=chunk_size,
        similarity_window=SEMANTIC_SIMILARITY_WINDOW,
        skip_window=SEMANTIC_SKIP_WINDOW,
        min_sentences_per_chunk=1,
    )
    chunks = chunker.chunk(text)
    chunks = _apply_overlap(chunks, chunk_size=chunk_size, chunk_overlap=chunk_overlap)
    return _chonkie_to_result(chunks, text)


def chunk_plain_text_file_content(
    *,
    filename: str,
    text: str,
    chunk_size: int,
    chunk_overlap: int,
    embedding_config: dict[str, Any],
) -> ChunkingResult:
    ext = file_extension(filename)
    if ext == ".md":
        return chunk_markdown_text(text, chunk_size=chunk_size, chunk_overlap=chunk_overlap)
    if ext == ".txt":
        return chunk_plain_text_semantic(
            text,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            embedding_config=embedding_config,
        )
    raise ValueError(f"Unsupported plain text extension: {ext!r}")


def chunk_markdown_direct(text: str, *, chunk_size: int, chunk_overlap: int) -> ChunkingResult:
    """不经过 MarkdownChef 的递归分块（用于单测或无 Pipeline 环境）。"""
    if not text.strip():
        return ChunkingResult(chunks=[], fulltext=text)
    chunker = RecursiveChunker.from_recipe("markdown", lang="en", chunk_size=chunk_size)
    chunks = chunker.chunk(text)
    chunks = _apply_overlap(chunks, chunk_size=chunk_size, chunk_overlap=chunk_overlap)
    return _chonkie_to_result(chunks, text)
