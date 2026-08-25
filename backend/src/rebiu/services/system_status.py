# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""系统状态聚合：Redis/Qdrant/Worker/MinerU/队列/KB 统计。"""

from datetime import UTC, datetime, timedelta

import httpx
from arq.connections import ArqRedis
from qdrant_client import AsyncQdrantClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.config import Settings
from rebiu.db.models import Document, IndexTask, KnowledgeBase, SystemConfig
from rebiu.db.models.enums import DocumentStatus, IndexTaskStatus, IndexTaskType, KnowledgeBaseStatus
from rebiu.schemas.admin_ops import (
    ComponentStatus,
    DemoModeStatus,
    IndexQueueStatus,
    KnowledgeBaseSummary,
    MinerUStatus,
    SystemStatusOut,
    WorkerStatus,
)
from rebiu.providers.parser.mineru import check_cloud_health
from rebiu.services.env_fallback import resolve_embedding_config, resolve_mineru_config
from rebiu.services.providers_factory import load_system_config


async def _check_redis(redis: ArqRedis) -> ComponentStatus:
    try:
        await redis.ping()
        return ComponentStatus(status="healthy")
    except Exception as exc:  # noqa: BLE001
        return ComponentStatus(status="unhealthy", detail=str(exc))


async def _check_qdrant(qdrant: AsyncQdrantClient) -> ComponentStatus:
    try:
        await qdrant.get_collections()
        return ComponentStatus(status="healthy")
    except Exception as exc:  # noqa: BLE001
        return ComponentStatus(status="unhealthy", detail=str(exc))


async def _check_worker(redis: ArqRedis, settings: Settings) -> WorkerStatus:
    try:
        exists = await redis.exists(settings.arq_health_check_key)
        if exists:
            return WorkerStatus(status="healthy", last_heartbeat=datetime.now(UTC))
        return WorkerStatus(status="unhealthy")
    except Exception:  # noqa: BLE001
        return WorkerStatus(status="unhealthy")


async def _check_mineru(
    system_config: SystemConfig,
    http: httpx.AsyncClient,
) -> MinerUStatus:
    cfg = resolve_mineru_config(system_config.mineru_config)
    api_key = cfg.get("api_key") or ""
    if not api_key:
        return MinerUStatus(status="unconfigured", queued_tasks=0)
    if await check_cloud_health(http):
        return MinerUStatus(status="healthy", queued_tasks=0)
    return MinerUStatus(status="unreachable", queued_tasks=0)


_PROCESSING_STATUSES = (
    DocumentStatus.PARSING,
    DocumentStatus.CHUNKING,
    DocumentStatus.EMBEDDING,
)


async def _index_queue_stats(session: AsyncSession) -> IndexQueueStatus:
    queued = await session.scalar(
        select(func.count())
        .select_from(Document)
        .where(Document.status == DocumentStatus.PENDING)
    ) or 0
    running = await session.scalar(
        select(func.count())
        .select_from(Document)
        .where(Document.status.in_(_PROCESSING_STATUSES))
    ) or 0
    since = datetime.now(UTC) - timedelta(hours=24)
    failed = await session.scalar(
        select(func.count())
        .select_from(Document)
        .where(
            Document.status == DocumentStatus.FAILED,
            Document.updated_at >= since,
        )
    ) or 0
    kb_rebuild_active = await session.scalar(
        select(func.count())
        .select_from(IndexTask)
        .where(
            IndexTask.task_type == IndexTaskType.KB_REBUILD,
            IndexTask.status.in_((IndexTaskStatus.QUEUED, IndexTaskStatus.RUNNING)),
        )
    ) or 0
    return IndexQueueStatus(
        queued=int(queued),
        running=int(running),
        failed_24h=int(failed),
        kb_rebuild_active=int(kb_rebuild_active),
    )


async def _kb_summary(session: AsyncSession) -> KnowledgeBaseSummary:
    rows = list(
        (await session.execute(select(KnowledgeBase.status, func.count()).group_by(KnowledgeBase.status))).all()
    )
    counts = {status: int(count) for status, count in rows}
    total = sum(counts.values())
    return KnowledgeBaseSummary(
        total=total,
        ready=counts.get(KnowledgeBaseStatus.READY, 0),
        rebuilding=counts.get(KnowledgeBaseStatus.REBUILDING, 0),
        empty=counts.get(KnowledgeBaseStatus.EMPTY, 0),
        disabled=counts.get(KnowledgeBaseStatus.DISABLED, 0),
    )


async def get_system_status(
    session: AsyncSession,
    *,
    settings: Settings,
    redis: ArqRedis,
    qdrant: AsyncQdrantClient,
    http: httpx.AsyncClient,
) -> SystemStatusOut:
    system_config = await load_system_config(session)

    return SystemStatusOut(
        api=ComponentStatus(status="healthy"),
        redis=await _check_redis(redis),
        qdrant=await _check_qdrant(qdrant),
        worker=await _check_worker(redis, settings),
        mineru=await _check_mineru(system_config, http),
        embedding=ComponentStatus(
            status="configured"
            if resolve_embedding_config(system_config.embedding_config).get("model")
            else "missing"
        ),
        rerank=ComponentStatus(
            status="configured"
            if (system_config.rerank_config or {}).get("vendor")
            and (system_config.rerank_config or {}).get("model")
            else "missing"
        ),
        index_queue=await _index_queue_stats(session),
        knowledge_bases=await _kb_summary(session),
        demo_mode=DemoModeStatus(enabled=bool(system_config.demo_mode_enabled)),
    )
