# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Keyword tier 标注（文件名 > 路径）。"""

from dataclasses import dataclass

from rebiu.db.models import Document

KEYWORD_CANDIDATE_CAP = 200


@dataclass(frozen=True)
class KeywordTierHit:
    document: Document
    match_tier: int
    match_sources: list[str]


def classify_keyword_tier(document: Document, keyword: str) -> KeywordTierHit | None:
    q_lower = keyword.lower()
    name_lower = document.filename.lower()
    if name_lower == q_lower or name_lower.startswith(q_lower):
        return KeywordTierHit(
            document=document,
            match_tier=1,
            match_sources=["exact_filename"],
        )
    path_lower = document.relative_path.lower()
    if q_lower in path_lower:
        return KeywordTierHit(
            document=document,
            match_tier=2,
            match_sources=["path_keyword"],
        )
    return None


def build_keyword_hits(documents: list[Document], keyword: str) -> list[KeywordTierHit]:
    hits: list[KeywordTierHit] = []
    for doc in documents[:KEYWORD_CANDIDATE_CAP]:
        classified = classify_keyword_tier(doc, keyword)
        if classified is not None:
            hits.append(classified)
    hits.sort(key=lambda item: (item.match_tier, item.document.filename.lower()))
    return hits
