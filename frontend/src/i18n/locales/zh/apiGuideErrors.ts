// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {
  codes: {
    validation: "query 为空、分页非法或参数越界",
    unauthorized: "缺少 Bearer、API Key 无效或已禁用",
    forbidden: "知识库 status=disabled",
    rateLimited: "超过 Key 或系统默认的每分钟配额",
    unavailable: "重建索引中或 Embedding/Rerank/Qdrant 等依赖不可用",
  },
} as const;
