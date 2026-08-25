from rebiu.core.exceptions import AppError
from rebiu.schemas.embedding_config import dump_embedding_config, parse_embedding_config
from rebiu.providers.embedding.registry import (
    resolve_effective_base_url,
    resolve_effective_path,
    resolve_max_batch_for_config,
)

cfg = parse_embedding_config(
    {
        "vendor": "dashscope",
        "model": "text-embedding-v4",
        "api_key": "test-key",
        "dimension": 1024,
        "batch_size": 10,
        "protocol_mode": "compatible",
    }
)
assert cfg.vendor == "dashscope"
assert dump_embedding_config(cfg)["dimension"] == 1024
assert resolve_effective_base_url(cfg).endswith("dashscope.aliyuncs.com")
assert resolve_effective_path(cfg) == "/compatible-mode/v1/embeddings"
assert resolve_max_batch_for_config(cfg) == 10

try:
    parse_embedding_config(
        {
            "model": "text-embedding-v4",
            "api_key": "k",
            "dimension": 1024,
            "batch_size": 10,
        }
    )
except AppError as exc:
    assert exc.status_code == 422
else:
    raise AssertionError("legacy flat embedding config should raise AppError")

print("PHASE2_OK")
