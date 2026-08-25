// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {
  request: {
    query: "检索问题；trim 后不可为空",
    top_k: "向量召回 chunk 数，1–200；省略时由服务端合并 KB overrides 与系统默认",
    rerank_top_n: "重排保留数，须 ≤ top_k",
  },
  response: {
    query: "回显请求中的 query",
    knowledge_base_id: "当前知识库 UUID（由 API Key 隐式绑定，请求中不可指定其他库）",
    knowledge_base_name: "知识库名称",
    parameters: "本次实际使用的 top_k / rerank_top_n（以响应为准，勿假设固定默认值）",
    chunks: "重排后的 chunk 命中列表，含完整 chunk 文本与轻量文档元数据",
    chunks_chunk_id: "Chunk UUID",
    chunks_document_id: "所属文档 UUID",
    chunks_filename: "文档文件名",
    chunks_relative_path: "库内逻辑路径",
    chunks_score: "该 chunk 的 rerank 分数",
    chunks_text: "完整 chunk 文本（来自 parsed fulltext 的 char 区间切片）",
    document_ids: "去重后的文档 UUID 列表，按该文档最高 chunk 分降序",
    meta_total_chunks_searched: "向量召回阶段 chunk 数",
    meta_total_chunks_reranked: "重排后返回的 chunk 数",
    meta_total_documents_matched: "document_ids 数量",
    meta_latency_ms: "本次检索耗时（毫秒）",
    meta_trace_id: "追踪 ID；响应头 X-Trace-Id 与之相同",
  },
} as const;
