# Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
"""Embedding dialect adapters."""

from rebiu.providers.embedding.dialects._base import EmbeddingDialectBase
from rebiu.providers.embedding.dialects.azure_openai import AzureOpenAIEmbedder
from rebiu.providers.embedding.dialects.dashscope import DashScopeEmbedder
from rebiu.providers.embedding.dialects.openai_like import OpenAILikeEmbedder
from rebiu.providers.embedding.dialects.voyage import VoyageEmbedder

__all__ = [
    "AzureOpenAIEmbedder",
    "DashScopeEmbedder",
    "EmbeddingDialectBase",
    "OpenAILikeEmbedder",
    "VoyageEmbedder",
]
