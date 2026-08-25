# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
#
# ARQ Worker 镜像；与 api 共享 backend 包。

FROM python:3.11-slim-bookworm

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

COPY backend/pyproject.toml /app/backend/
COPY backend/src /app/backend/src

RUN pip install --upgrade pip \
    && pip install /app/backend

CMD ["arq", "rebiu.workers.settings.WorkerSettings"]
