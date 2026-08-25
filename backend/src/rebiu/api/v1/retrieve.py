# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""v1 检索路由。"""

import httpx
from fastapi import APIRouter, Depends, Request, Response
from qdrant_client import AsyncQdrantClient
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.api.deps import get_app_settings, get_db, get_qdrant
from rebiu.api.v1.deps import ApiKeyContext, enforce_rate_limit
from rebiu.config import Settings
from rebiu.schemas.retrieval import RetrieveRequest, RetrieveResponse
from rebiu.services.retrieval import retrieve_chunks

router = APIRouter(prefix="/v1", tags=["retrieval-v1"])


def _apply_rate_limit_headers(request: Request, response: Response) -> None:
    if hasattr(request.state, "rate_limit_limit"):
        response.headers["X-RateLimit-Limit"] = str(request.state.rate_limit_limit)
        response.headers["X-RateLimit-Remaining"] = str(request.state.rate_limit_remaining)
        response.headers["X-RateLimit-Reset"] = str(request.state.rate_limit_reset)


@router.get("/health")
async def v1_health() -> dict[str, str]:
    return {"status": "ok"}


@router.post("/retrieve", response_model=RetrieveResponse)
async def retrieve(
    body: RetrieveRequest,
    request: Request,
    response: Response,
    ctx: ApiKeyContext = Depends(enforce_rate_limit),
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
    qdrant: AsyncQdrantClient = Depends(get_qdrant),
) -> RetrieveResponse:
    http: httpx.AsyncClient = request.app.state.http
    trace_id = getattr(request.state, "trace_id", "")
    result = await retrieve_chunks(
        db,
        ctx.knowledge_base,
        body,
        settings=settings,
        http_client=http,
        qdrant_client=qdrant,
        trace_id=trace_id,
    )
    _apply_rate_limit_headers(request, response)
    return result
