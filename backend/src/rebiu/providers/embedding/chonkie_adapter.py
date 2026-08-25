# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
Chonkie SemanticChunker 用的 vendor-aware Embedding 适配器（同步 httpx）。
"""

from __future__ import annotations

from typing import Any

import httpx
import numpy as np
from chonkie.embeddings.base import BaseEmbeddings
from chonkie.tokenizer import CharacterTokenizer

from rebiu.providers.embedding._http import parse_embedding_response
from rebiu.providers.embedding.payloads import (
    build_request_body,
    build_request_headers,
    resolve_embed_url,
)
from rebiu.schemas.embedding_config import parse_embedding_config
from rebiu.services.config_values import resolve_embedding_batch_size


class VendorAwareChonkieEmbeddings(BaseEmbeddings):
    """将系统 embedding_config（vendor union）桥接到 Chonkie BaseEmbeddings。"""

    def __init__(self, *, config: dict[str, Any], batch_size: int) -> None:
        super().__init__()
        self._config = config
        self._batch_size = batch_size
        self._dimension = int(config["dimension"])
        self._timeout_s = float(config.get("timeout_s") or 60)
        self._tokenizer = CharacterTokenizer()

    def _post_embeddings(self, texts: list[str]) -> list[np.ndarray]:
        if not texts:
            return []
        with httpx.Client(timeout=self._timeout_s) as client:
            response = client.post(
                resolve_embed_url(self._config),
                headers=build_request_headers(self._config),
                json=build_request_body(self._config, texts, purpose="document"),
            )
            response.raise_for_status()
            payload = response.json()
        if not isinstance(payload, dict):
            raise ValueError("embedding upstream response must be a JSON object")
        vectors = parse_embedding_response(self._config, payload)
        return [np.array(vec, dtype=np.float32) for vec in vectors]

    def embed(self, text: str) -> np.ndarray:
        vectors = self._post_embeddings([text])
        if not vectors:
            raise RuntimeError("Embedding API returned no vectors")
        return vectors[0]

    def embed_batch(self, texts: list[str]) -> list[np.ndarray]:
        if not texts:
            return []
        all_vectors: list[np.ndarray] = []
        for start in range(0, len(texts), self._batch_size):
            batch = texts[start : start + self._batch_size]
            all_vectors.extend(self._post_embeddings(batch))
        return all_vectors

    @property
    def dimension(self) -> int:
        return self._dimension

    def get_tokenizer(self) -> CharacterTokenizer:
        return self._tokenizer

    def __repr__(self) -> str:
        return (
            f"VendorAwareChonkieEmbeddings(vendor={self._config.get('vendor')!r}, "
            f"model={self._config.get('model')!r})"
        )


def build_chonkie_embeddings(embedding_config: dict[str, Any]) -> VendorAwareChonkieEmbeddings:
    stored = dict(embedding_config or {})
    parsed = parse_embedding_config(stored)
    data = parsed.model_dump(mode="json")
    return VendorAwareChonkieEmbeddings(
        config=data,
        batch_size=resolve_embedding_batch_size(data),
    )
