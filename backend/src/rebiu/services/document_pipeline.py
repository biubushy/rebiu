# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
文档索引流水线：解析 → 切片 → 向量化三阶段，支持从失败步骤断点续跑。
"""

import enum
import uuid
from pathlib import Path

from arq.connections import ArqRedis
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from rebiu.core.exceptions import AppError, ErrorCode
from rebiu.db.models import Chunk, Document
from rebiu.db.models.enums import DocumentStatus


class PipelineStep(str, enum.Enum):
    PARSE = "parse"
    CHUNK = "chunk"
    EMBED = "embed"


def _parsed_artifacts_exist(doc: Document) -> bool:
    if not doc.parsed_path:
        return False
    parsed_dir = Path(doc.parsed_path)
    if not parsed_dir.is_dir():
        return False
    if doc.fulltext_path and Path(doc.fulltext_path).is_file():
        return True
    for name in ("content_list_v2.json", "content_list.json"):
        if (parsed_dir / name).exists():
            return True
    return any(parsed_dir.glob("*content_list*.json"))


async def count_document_chunks(session: AsyncSession, document_id: uuid.UUID) -> int:
    return int(
        await session.scalar(
            select(func.count()).select_from(Chunk).where(Chunk.document_id == document_id)
        )
        or 0
    )


async def detect_resume_step(session: AsyncSession, doc: Document) -> PipelineStep:
    """
    根据已有产物推断应从哪一阶段继续：
    - 已有 chunks + fulltext → EMBED
    - 已有 parsed 产物、无 chunks → CHUNK
    - 否则 → PARSE
    """
    chunk_count = await count_document_chunks(session, doc.id)
    if chunk_count > 0 and doc.fulltext_path and Path(doc.fulltext_path).is_file():
        return PipelineStep.EMBED
    if _parsed_artifacts_exist(doc):
        return PipelineStep.CHUNK
    return PipelineStep.PARSE


def status_for_step(step: PipelineStep) -> DocumentStatus:
    if step == PipelineStep.PARSE:
        return DocumentStatus.PARSING
    if step == PipelineStep.CHUNK:
        return DocumentStatus.CHUNKING
    return DocumentStatus.EMBEDDING


_ARQ_JOB_KEY_PREFIXES = ("arq:result:", "arq:in-progress:", "arq:job:", "arq:retry:")


def document_embedding_failure_message(vendor: str, exc: Exception) -> str:
    """供索引 EMBED 阶段写入 doc.error_message（不含凭据，spec FR-016/FR-017）。"""
    from rebiu.core.exceptions import embedding_failure_from_exception

    return embedding_failure_from_exception(vendor, exc).message


async def clear_arq_job_keys(redis: ArqRedis, job_id: str) -> None:
    """清除 ARQ 残留键，避免固定 _job_id 在断点重试时无法重新入队。"""
    for prefix in _ARQ_JOB_KEY_PREFIXES:
        await redis.delete(f"{prefix}{job_id}")


async def enqueue_pipeline_step(redis: ArqRedis, document_id: uuid.UUID, step: PipelineStep) -> None:
    """按阶段入队 ARQ 任务。"""
    job_map = {
        PipelineStep.PARSE: ("parse_document", f"doc:{document_id}"),
        PipelineStep.CHUNK: ("chunk_document", f"chunk:{document_id}"),
        PipelineStep.EMBED: ("embed_document_chunks", f"embed:{document_id}"),
    }
    fn_name, job_id = job_map[step]
    await clear_arq_job_keys(redis, job_id)
    await redis.enqueue_job(fn_name, str(document_id), _job_id=job_id)


async def enqueue_document_resume(
    redis: ArqRedis,
    session: AsyncSession,
    doc: Document,
    *,
    force_step: PipelineStep | None = None,
) -> PipelineStep:
    """检测（或强制）续跑阶段并入队。"""
    if doc.status == DocumentStatus.READY and force_step is None:
        raise AppError(
            ErrorCode.VALIDATION_ERROR,
            "就绪文档请使用 reindex 重新索引",
            status_code=400,
        )
    step = force_step or await detect_resume_step(session, doc)
    doc.status = status_for_step(step)
    doc.error_message = None
    await session.commit()
    await enqueue_pipeline_step(redis, doc.id, step)
    return step


async def prepare_document_retry(
    session: AsyncSession,
    doc: Document,
    *,
    from_scratch: bool = False,
) -> PipelineStep:
    """
    为重试准备文档状态。
    from_scratch=True 时清除 parsed/chunks 产物引用（不删磁盘），从 PARSE 开始。
    """
    from rebiu.services.upload_types import is_folder_placeholder_filename

    if is_folder_placeholder_filename(doc.filename):
        doc.status = DocumentStatus.READY
        doc.error_message = None
        await session.commit()
        await session.refresh(doc)
        return PipelineStep.PARSE

    if from_scratch:
        doc.parsed_path = None
        doc.fulltext_path = None
        await session.execute(Chunk.__table__.delete().where(Chunk.document_id == doc.id))
        step = PipelineStep.PARSE
    else:
        step = await detect_resume_step(session, doc)

    doc.status = status_for_step(step)
    doc.error_message = None
    await session.commit()
    await session.refresh(doc)
    return step
