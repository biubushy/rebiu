from rebiu.core.exceptions import AppError
from rebiu.schemas.rerank_config import dump_rerank_config, parse_rerank_config
from rebiu.providers.rerank.registry import resolve_effective_base_url, resolve_effective_path

cfg = parse_rerank_config(
    {
        "vendor": "jina",
        "model": "jina-reranker-v2-base-multilingual",
        "api_key": "test-key",
    }
)
assert cfg.vendor == "jina"
assert dump_rerank_config(cfg)["vendor"] == "jina"
assert resolve_effective_base_url(cfg).endswith("jina.ai/v1")
assert resolve_effective_path(cfg) == "/rerank"

try:
    parse_rerank_config({"provider": "jina", "model": "x", "api_key": "k"})
except AppError as exc:
    assert exc.status_code == 422
else:
    raise AssertionError("legacy provider key should raise AppError")

print("PHASE2_OK")
