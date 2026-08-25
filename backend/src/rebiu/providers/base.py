# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
Provider Protocol 定义：Embedding、Rerank、Parser、VectorStore、BlobStorage。
"""

from dataclasses import dataclass
from pathlib import Path
from typing import Literal, Protocol, runtime_checkable


@dataclass
class VectorPoint:
    id: str
    vector: list[float]
    payload: dict


@dataclass
class ScoredPoint:
    id: str
    score: float
    payload: dict


@dataclass
class ParsedDocument:
    parsed_dir: Path
    content_list_path: Path | None
    fulltext_path: Path | None


@runtime_checkable
class EmbeddingProvider(Protocol):
    async def embed(
        self,
        texts: list[str],
        *,
        purpose: Literal["query", "document"] = "document",
    ) -> list[list[float]]: ...

    @property
    def dimension(self) -> int: ...


@runtime_checkable
class RerankProvider(Protocol):
    async def rerank(
        self, query: str, docs: list[str], top_n: int
    ) -> list[tuple[int, float]]: ...


@runtime_checkable
class ParserProvider(Protocol):
    async def parse(self, file_path: Path, mime: str) -> ParsedDocument: ...


@runtime_checkable
class VectorStore(Protocol):
    async def ensure_collection(self, name: str, dim: int) -> None: ...

    async def upsert(self, collection: str, points: list[VectorPoint]) -> None: ...

    async def search(
        self,
        collection: str,
        vector: list[float],
        limit: int,
        *,
        query_filter=None,
        timeout: float | None = None,
    ) -> list[ScoredPoint]: ...

    async def delete_by_document(self, collection: str, document_id: str) -> None: ...

    async def delete_collection(self, name: str) -> None: ...


@runtime_checkable
class BlobStorage(Protocol):
    async def write_raw(
        self, kb_id: str, doc_id: str, filename: str, data: bytes
    ) -> Path: ...

    async def read_bytes(self, path: Path) -> bytes: ...

    async def ensure_parsed_dir(self, kb_id: str, doc_id: str) -> Path: ...
