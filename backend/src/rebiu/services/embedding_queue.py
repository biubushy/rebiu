# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
嵌入任务队列槽位：serial（单文件串行）与 parallel（多文件并行）模式。

serial 模式 MUST NOT 在任务内 busy-wait：否则会占满 ARQ worker 槽位并在 job_timeout 内
被强杀，文档永久停留在 EMBEDDING。无法立即获锁时使用 arq.Retry 释放 worker 并延迟重试。
"""

import uuid
from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from arq.connections import ArqRedis
from arq.worker import Retry

from rebiu.db.models import SystemConfig

SERIAL_LOCK_KEY = "rebiu:embed:serial_lock"
PARALLEL_SLOT_PREFIX = "rebiu:embed:parallel_slot:"
SLOT_TTL_S = 900
LOCK_RETRY_DEFER_S = 5


@asynccontextmanager
async def embedding_queue_slot(
    redis: ArqRedis,
    system_config: SystemConfig,
) -> AsyncIterator[None]:
    """
    嵌入阶段并发控制：
    - serial：全局 Redis 锁，同一时刻仅一个 embed 任务
    - parallel：Redis 计数信号量，上限 embedding_queue_concurrency
    """
    mode = (system_config.embedding_queue_mode or "parallel").lower()
    if mode == "serial":
        token = uuid.uuid4().hex
        acquired = await redis.set(SERIAL_LOCK_KEY, token, ex=SLOT_TTL_S, nx=True)
        if not acquired:
            raise Retry(defer=LOCK_RETRY_DEFER_S)
        try:
            yield
        finally:
            current = await redis.get(SERIAL_LOCK_KEY)
            if current and (
                current.decode() if isinstance(current, bytes) else current
            ) == token:
                await redis.delete(SERIAL_LOCK_KEY)
    else:
        limit = max(int(system_config.embedding_queue_concurrency or 1), 1)
        slot_key = None
        for index in range(limit):
            candidate = f"{PARALLEL_SLOT_PREFIX}{index}"
            if await redis.set(candidate, "1", ex=SLOT_TTL_S, nx=True):
                slot_key = candidate
                break
        if slot_key is None:
            raise Retry(defer=LOCK_RETRY_DEFER_S)
        try:
            yield
        finally:
            await redis.delete(slot_key)
