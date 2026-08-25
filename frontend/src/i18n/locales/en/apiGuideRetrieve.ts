// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {
  request: {
    query: "Search question; must be non-empty after trim",
    top_k: "Vector recall chunk count, 1–200; server merges KB overrides and system defaults when omitted",
    rerank_top_n: "Rerank keep count; must be ≤ top_k",
  },
  response: {
    query: "Echo of request query",
    knowledge_base_id: "Current knowledge base UUID (bound by API Key; cannot specify another KB in the request)",
    knowledge_base_name: "Knowledge base name",
    parameters: "Effective top_k / rerank_top_n for this call (trust response, not assumed defaults)",
    chunks: "Reranked chunk hits with full chunk text and light document metadata",
    chunks_chunk_id: "Chunk UUID",
    chunks_document_id: "Owning document UUID",
    chunks_filename: "Document filename",
    chunks_relative_path: "Logical path in the KB",
    chunks_score: "Rerank score for this chunk",
    chunks_text: "Full chunk text (char_start/end slice from parsed fulltext)",
    document_ids: "Deduplicated document UUIDs, ordered by max chunk score descending",
    meta_total_chunks_searched: "Chunks recalled in vector stage",
    meta_total_chunks_reranked: "Chunks returned after rerank",
    meta_total_documents_matched: "Count of document_ids",
    meta_latency_ms: "Retrieval latency (milliseconds)",
    meta_trace_id: "Trace ID; matches response header X-Trace-Id",
  },
} as const;
