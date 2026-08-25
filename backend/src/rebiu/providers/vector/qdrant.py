# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Qdrant VectorStore 骨架。"""

import math

from qdrant_client import AsyncQdrantClient
from qdrant_client.http import models as qmodels
from qdrant_client.http.exceptions import UnexpectedResponse

from rebiu.providers.base import ScoredPoint, VectorPoint


class QdrantVectorStore:
    def __init__(self, client: AsyncQdrantClient) -> None:
        self._client = client

    async def ensure_collection(self, name: str, dim: int) -> None:
        exists = await self._client.collection_exists(name)
        if not exists:
            await self._client.create_collection(
                collection_name=name,
                vectors_config=qmodels.VectorParams(size=dim, distance=qmodels.Distance.COSINE),
            )

    async def upsert(self, collection: str, points: list[VectorPoint]) -> None:
        if not points:
            return
        await self._client.upsert(
            collection_name=collection,
            points=[
                qmodels.PointStruct(id=p.id, vector=p.vector, payload=p.payload) for p in points
            ],
        )

    async def search(
        self,
        collection: str,
        vector: list[float],
        limit: int,
        *,
        query_filter: qmodels.Filter | None = None,
        timeout: float | None = None,
    ) -> list[ScoredPoint]:
        kwargs: dict = {
            "collection_name": collection,
            "query": vector,
            "limit": limit,
            "with_payload": True,
        }
        if query_filter is not None:
            kwargs["query_filter"] = query_filter
        if timeout is not None:
            # Qdrant HTTP query param `timeout` 仅接受整秒；浮点会导致 400。
            kwargs["timeout"] = max(1, math.ceil(float(timeout)))
        response = await self._client.query_points(**kwargs)
        return [
            ScoredPoint(
                id=str(point.id),
                score=float(point.score or 0.0),
                payload=point.payload or {},
            )
            for point in response.points
        ]

    async def delete_by_document(self, collection: str, document_id: str) -> None:
        """按 document_id 删点；集合不存在时视为已无向量。"""
        if not await self._client.collection_exists(collection):
            return
        try:
            await self._client.delete(
                collection_name=collection,
                points_selector=qmodels.FilterSelector(
                    filter=qmodels.Filter(
                        must=[
                            qmodels.FieldCondition(
                                key="document_id",
                                match=qmodels.MatchValue(value=document_id),
                            )
                        ]
                    )
                ),
            )
        except UnexpectedResponse as exc:
            if exc.status_code == 404:
                return
            raise

    async def delete_collection(self, name: str) -> None:
        if await self._client.collection_exists(name):
            await self._client.delete_collection(name)

    async def ping(self) -> bool:
        await self._client.get_collections()
        return True
