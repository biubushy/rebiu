"""MinerU api_key is required after secret merge."""

from __future__ import annotations

import pytest

from rebiu.core.exceptions import AppError
from rebiu.services.system_config import _assert_mineru_api_key
from rebiu.services.config_resolver import merge_secret_updates


def test_mineru_api_key_required_when_empty() -> None:
    with pytest.raises(AppError) as exc_info:
        _assert_mineru_api_key({"base_url": "https://mineru.net/api/v4", "api_key": ""})
    assert exc_info.value.status_code == 422


def test_mineru_api_key_placeholder_not_accepted() -> None:
    with pytest.raises(AppError):
        _assert_mineru_api_key({"api_key": "***"})


def test_mineru_merge_keeps_existing_key() -> None:
    merged = merge_secret_updates({"api_key": "stored-key"}, {"api_key": "***", "language": "ch"})
    _assert_mineru_api_key(merged)
    assert merged["api_key"] == "stored-key"


def test_mineru_merge_empty_clears_then_rejected() -> None:
    merged = merge_secret_updates({"api_key": "stored-key"}, {"api_key": ""})
    with pytest.raises(AppError):
        _assert_mineru_api_key(merged)
