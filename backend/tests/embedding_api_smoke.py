"""In-container API smoke for embedding adapter validation."""

from __future__ import annotations

import json
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8080"


def main() -> None:
    login = urllib.request.Request(
        f"{BASE}/admin/auth/login",
        data=json.dumps({"username": "admin", "password": "changeme"}).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    token = json.load(urllib.request.urlopen(login))["access_token"]
    print("LOGIN_OK")

    def put(body: dict, label: str) -> int:
        req = urllib.request.Request(
            f"{BASE}/admin/system/config",
            data=json.dumps(body).encode(),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {token}",
            },
            method="PUT",
        )
        try:
            urllib.request.urlopen(req)
            code = 200
        except urllib.error.HTTPError as exc:
            code = exc.code
        print(f"{label}_HTTP:{code}")
        return code

    vl = put(
        {
            "embedding_config": {
                "vendor": "jina",
                "model": "jina-embeddings-v5-omni-small",
                "api_key": "k",
                "dimension": 1024,
                "batch_size": 32,
            }
        },
        "VL",
    )
    legacy = put(
        {
            "embedding_config": {
                "model": "x",
                "api_key": "k",
                "dimension": 1024,
                "batch_size": 10,
            }
        },
        "LEGACY",
    )
    if vl != 422 or legacy != 422:
        raise SystemExit(1)
    print("API_EMBEDDING_SMOKE_OK")


if __name__ == "__main__":
    main()
