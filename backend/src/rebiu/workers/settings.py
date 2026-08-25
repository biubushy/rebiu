# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
ARQ WorkerSettings：注册索引任务，startup 注入共享客户端。
"""

import httpx
from arq.connections import RedisSettings
from arq.worker import func
from qdrant_client import AsyncQdrantClient

from rebiu.config import get_settings
from rebiu.db.session import init_engine
from rebiu.workers.tasks import (
    chunk_document,
    embed_document_chunks,
    migrate_document_paths,
    parse_document,
    rebuild_knowledge_base,
)


async def startup(ctx: dict) -> None:
    settings = get_settings()
    init_engine(settings.database_url)
    ctx["http"] = httpx.AsyncClient(timeout=httpx.Timeout(120.0))
    ctx["qdrant"] = AsyncQdrantClient(
        url=settings.qdrant_url,
        prefer_grpc=False,
        check_compatibility=False,
    )
    ctx["settings"] = settings


async def shutdown(ctx: dict) -> None:
    if "http" in ctx:
        await ctx["http"].aclose()
    if "qdrant" in ctx:
        await ctx["qdrant"].close()


_settings = get_settings()


class WorkerSettings:
    redis_settings = RedisSettings.from_dsn(_settings.redis_url)
    health_check_key = _settings.arq_health_check_key
    max_jobs = _settings.worker_max_jobs
    on_startup = startup
    on_shutdown = shutdown
    functions = [
        func(parse_document, timeout=600, max_tries=3),
        func(chunk_document, timeout=600, max_tries=3),
        func(embed_document_chunks, timeout=3600, max_tries=500),
        func(rebuild_knowledge_base, timeout=7200, max_tries=2),
        func(migrate_document_paths, timeout=3600, max_tries=2),
    ]
    cron_jobs: list = []
