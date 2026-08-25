// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {
  codes: {
    validation: "Empty query, invalid pagination, or out-of-range parameters",
    unauthorized: "Missing Bearer, invalid or disabled API Key",
    forbidden: "Knowledge base status=disabled",
    rateLimited: "Exceeded per-minute quota for Key or system default",
    unavailable: "Rebuilding index or Embedding/Rerank/Qdrant dependency unavailable",
  },
} as const;
