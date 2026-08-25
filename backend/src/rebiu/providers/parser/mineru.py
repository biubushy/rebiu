# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""
MinerU 云端精准解析 API（v4）Provider。

协议：https://mineru.net/apiManage/docs
- 本地文件：POST /file-urls/batch → PUT 上传 → GET /extract-results/batch/{batch_id}
- 结果：full_zip_url 解压后读取 content_list*.json
"""

from __future__ import annotations

import asyncio
import io
import uuid
import zipfile
from pathlib import Path

import httpx

from rebiu.providers.base import ParsedDocument
from rebiu.services.upload_types import resolve_mineru_model_version

CLOUD_API_V4_DEFAULT = "https://mineru.net/api/v4"
CLOUD_HEALTH_URL = "https://mineru.net/api/v1/health"
_DONE_STATES = {"done"}
_FAILED_STATES = {"failed"}
_PENDING_STATES = {"waiting-file", "pending", "running", "converting"}


class MinerUCloudError(RuntimeError):
    """MinerU 云端 API 业务错误。"""


class MinerUParser:
    """mineru.net 精准解析 API v4 客户端。"""

    def __init__(
        self,
        *,
        base_url: str,
        http_client: httpx.AsyncClient,
        api_key: str,
        poll_interval_s: float = 5.0,
        timeout_s: float = 600.0,
        language: str = "ch",
        enable_formula: bool = True,
        enable_table: bool = True,
        is_ocr: bool = False,
        page_ranges: str | None = None,
    ) -> None:
        if not api_key:
            raise ValueError("MinerU cloud API requires api_key")
        self._last_batch_id: str | None = None
        self._base_url = base_url.rstrip("/")
        self._http = http_client
        self._api_key = api_key
        self._poll_interval_s = poll_interval_s
        self._timeout_s = timeout_s
        self._language = language
        self._enable_formula = enable_formula
        self._enable_table = enable_table
        self._is_ocr = is_ocr
        self._page_ranges = page_ranges

    @property
    def cloud_task_id(self) -> str | None:
        """最近一次 batch_id，供 worker 持久化。"""
        return self._last_batch_id

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
            "Accept": "*/*",
        }

    async def parse(self, file_path: Path, mime: str, *, output_dir: Path) -> ParsedDocument:
        output_dir.mkdir(parents=True, exist_ok=True)
        model_version = self._resolve_model_version(file_path)
        batch_id, upload_url = await self._request_upload_url(file_path.name, model_version)
        self._last_batch_id = batch_id
        await self._upload_file(upload_url, file_path)
        zip_url = await self._poll_batch_until_done(batch_id, file_path.name)
        await self._download_and_extract(zip_url, output_dir)
        content_list_path = self._resolve_content_list(output_dir)
        fulltext_path = self._resolve_fulltext(output_dir)
        return ParsedDocument(
            parsed_dir=output_dir,
            content_list_path=content_list_path,
            fulltext_path=fulltext_path,
        )

    def _resolve_model_version(self, file_path: Path) -> str:
        return resolve_mineru_model_version(file_path.name)

    async def _request_upload_url(self, filename: str, model_version: str) -> tuple[str, str]:
        data_id = f"rebiu-{uuid.uuid4().hex[:24]}"
        body: dict = {
            "files": [{"name": filename, "data_id": data_id}],
            "model_version": model_version,
            "language": self._language,
            "enable_formula": self._enable_formula,
            "enable_table": self._enable_table,
        }
        file_entry = body["files"][0]
        if model_version in {"pipeline", "vlm"}:
            file_entry["is_ocr"] = self._is_ocr
        if self._page_ranges:
            file_entry["page_ranges"] = self._page_ranges

        response = await self._http.post(
            f"{self._base_url}/file-urls/batch",
            headers=self._headers(),
            json=body,
            timeout=60.0,
        )
        response.raise_for_status()
        payload = self._unwrap(response.json())
        batch_id = str(payload["batch_id"])
        file_urls = payload.get("file_urls") or []
        if not file_urls:
            raise MinerUCloudError("MinerU file_urls missing in batch response")
        return batch_id, str(file_urls[0])

    async def _upload_file(self, upload_url: str, file_path: Path) -> None:
        content = file_path.read_bytes()
        response = await self._http.put(
            upload_url,
            content=content,
            timeout=self._timeout_s,
        )
        if response.status_code not in (200, 201):
            raise MinerUCloudError(
                f"MinerU OSS upload failed: HTTP {response.status_code}"
            )

    async def _poll_batch_until_done(self, batch_id: str, filename: str) -> str:
        deadline = asyncio.get_event_loop().time() + self._timeout_s
        while asyncio.get_event_loop().time() < deadline:
            response = await self._http.get(
                f"{self._base_url}/extract-results/batch/{batch_id}",
                headers=self._headers(),
                timeout=60.0,
            )
            response.raise_for_status()
            payload = self._unwrap(response.json())
            results = payload.get("extract_result") or []
            entry = self._match_extract_result(results, filename)
            if entry is None:
                await asyncio.sleep(self._poll_interval_s)
                continue

            state = str(entry.get("state", "")).lower()
            if state in _DONE_STATES:
                zip_url = entry.get("full_zip_url")
                if not zip_url:
                    raise MinerUCloudError("MinerU done but full_zip_url missing")
                return str(zip_url)
            if state in _FAILED_STATES:
                raise MinerUCloudError(
                    entry.get("err_msg") or "MinerU extract failed"
                )
            if state in _PENDING_STATES:
                await asyncio.sleep(self._poll_interval_s)
                continue

            await asyncio.sleep(self._poll_interval_s)

        raise TimeoutError(f"MinerU batch {batch_id} timed out")

    async def _download_and_extract(self, zip_url: str, output_dir: Path) -> None:
        response = await self._http.get(zip_url, timeout=self._timeout_s)
        response.raise_for_status()
        with zipfile.ZipFile(io.BytesIO(response.content)) as archive:
            archive.extractall(output_dir)

    @staticmethod
    def _unwrap(payload: dict) -> dict:
        code = payload.get("code")
        if code != 0:
            raise MinerUCloudError(payload.get("msg") or f"MinerU API error code={code}")
        data = payload.get("data")
        if not isinstance(data, dict):
            raise MinerUCloudError(f"MinerU API invalid data: {payload}")
        return data

    @staticmethod
    def _match_extract_result(results: list, filename: str) -> dict | None:
        if not results:
            return None
        for item in results:
            if not isinstance(item, dict):
                continue
            if item.get("file_name") == filename:
                return item
        return results[0] if isinstance(results[0], dict) else None

    def _resolve_content_list(self, output_dir: Path) -> Path | None:
        for name in ("content_list_v2.json", "content_list.json"):
            candidate = output_dir / name
            if candidate.exists():
                return candidate
        v2 = sorted(output_dir.glob("*content_list_v2.json"))
        if v2:
            return v2[0]
        legacy = sorted(output_dir.glob("*content_list.json"))
        if legacy:
            return legacy[0]
        return None

    @staticmethod
    def _resolve_fulltext(output_dir: Path) -> Path | None:
        for name in ("fulltext.txt", "full.md"):
            candidate = output_dir / name
            if candidate.exists():
                return candidate
        md_files = sorted(output_dir.glob("**/full.md"))
        return md_files[0] if md_files else None


async def check_cloud_health(http: httpx.AsyncClient) -> bool:
    """探测 mineru.net 平台可达性（/api/v1/health）。"""
    try:
        response = await http.get(CLOUD_HEALTH_URL, timeout=5.0)
        if response.status_code != 200:
            return False
        payload = response.json()
        return payload.get("status") == "ok" or payload.get("code") == 0
    except Exception:  # noqa: BLE001
        return False
