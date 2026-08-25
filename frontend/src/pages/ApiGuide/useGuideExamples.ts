// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Contract-aligned sample JSON and code snippets (English literals only). */

import { useMemo } from "react";

export function useGuideExamples(origin: string, kbId: string | undefined, kbName: string | undefined) {
  return useMemo(() => {
    const kbUuid = kbId ?? "550e8400-e29b-41d4-a716-446655440000";
    const name = kbName ?? "Sample knowledge base";
    const docId = "660e8400-e29b-41d4-a716-446655440001";
    const chunkId = "770e8400-e29b-41d4-a716-446655440002";
    const sampleQuery = "What is the refund policy?";
    const sampleChunkText = "Refund policy: 7-day no-questions refund.";
    const sampleFulltext = "Refund policy: 7-day no-questions refund.\n\nContact support for details.";

    const requestBody = {
      query: sampleQuery,
      top_k: 50,
      rerank_top_n: 10,
    };

    const responseBody = {
      query: sampleQuery,
      knowledge_base_id: kbUuid,
      knowledge_base_name: name,
      parameters: {
        top_k: 50,
        rerank_top_n: 10,
      },
      chunks: [
        {
          chunk_id: chunkId,
          document_id: docId,
          filename: "user-guide.pdf",
          relative_path: "policies/user-guide.pdf",
          score: 0.92,
          char_start: 0,
          char_end: 42,
          structure_path: "H2>Refund policy",
          text: sampleChunkText,
        },
      ],
      document_ids: [docId],
      meta: {
        total_chunks_searched: 50,
        total_chunks_reranked: 10,
        total_documents_matched: 1,
        latency_ms: 1234,
        trace_id: "880e8400-e29b-41d4-a716-446655440003",
      },
    };

    const contentResponseBody = {
      document_id: docId,
      filename: "user-guide.pdf",
      relative_path: "policies/user-guide.pdf",
      mime_type: "application/pdf",
      content: sampleFulltext,
      truncated: false,
      download_url: `/v1/documents/${docId}/download`,
    };

    const listResponseBody = {
      items: [
        {
          document_id: docId,
          filename: "user-guide.pdf",
          relative_path: "policies/user-guide.pdf",
          mime_type: "application/pdf",
          file_size_bytes: 4096,
          status: "ready",
          created_at: "2026-07-28T10:00:00Z",
          updated_at: "2026-07-28T12:00:00Z",
        },
      ],
      total: 1,
      page: 1,
      page_size: 20,
      path_prefix: "policies",
    };

    const errorBody = {
      error: {
        code: "KNOWLEDGE_BASE_UNAVAILABLE",
        message: "Knowledge base is rebuilding index; please retry later",
        trace_id: "880e8400-e29b-41d4-a716-446655440003",
        details: {
          knowledge_base_id: kbUuid,
          status: "rebuilding",
        },
      },
    };

    const rateLimitErrorBody = {
      error: {
        code: "RATE_LIMITED",
        message: "Rate limit exceeded",
        trace_id: "880e8400-e29b-41d4-a716-446655440004",
        details: { limit: 60, reset: 1730000060 },
      },
    };

    const curlRetrieve = `curl -sS -X POST "${origin}/v1/retrieve" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"query":"What is the refund policy?"}'`;

    const curlList = `curl -sS "${origin}/v1/documents?path_prefix=policies&page=1&page_size=50" \\
  -H "Authorization: Bearer YOUR_API_KEY"`;

    const curlListPaginate = `# Paginate: increment page based on total
curl -sS "${origin}/v1/documents?page=2&page_size=100" \\
  -H "Authorization: Bearer YOUR_API_KEY"`;

    const curlContent = `curl -sS "${origin}/v1/documents/${docId}/content" \\
  -H "Authorization: Bearer YOUR_API_KEY"`;

    const curlDownload = `curl -sS -L "${origin}/v1/documents/${docId}/download" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -o user-guide.pdf`;

    const curlHealth = `curl -sS "${origin}/v1/health"`;

    const fetchRetrieve = `const res = await fetch("${origin}/v1/retrieve", {
  method: "POST",
  headers: {
    Authorization: "Bearer YOUR_API_KEY",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ query: "What is the refund policy?", top_k: 50 }),
});
if (!res.ok) throw new Error(await res.text());
const data = await res.json();
// Effective params: data.parameters
// Evidence: data.chunks
// Audit doc set: data.document_ids`;

    const pythonRetrieve = `import requests

r = requests.post(
    "${origin}/v1/retrieve",
    headers={"Authorization": "Bearer YOUR_API_KEY"},
    json={"query": "What is the refund policy?"},
    timeout=120,
)
r.raise_for_status()
data = r.json()
print(data["parameters"], len(data["chunks"]), data["document_ids"])`;

    const pythonList = `import requests

r = requests.get(
    "${origin}/v1/documents",
    headers={"Authorization": "Bearer YOUR_API_KEY"},
    params={"path_prefix": "policies", "page_size": 100},
    timeout=30,
)
r.raise_for_status()
payload = r.json()
for item in payload["items"]:
    print(item["relative_path"], item["status"])`;

    const ragPseudo = `// 1) Retrieve chunks
const { chunks, document_ids, meta } = await retrieve(query);

// 2) Build context from chunk evidence
const blocks = chunks.map((c, i) =>
  \`[${"${i + 1}"}] ${"${c.filename}"} (${"${c.relative_path}"})\\n${"${c.text}"}\`
);

// 3) Expand to full parsed text when needed
for (const docId of document_ids) {
  const full = await fetch(\`${origin}/v1/documents/\${docId}/content\`, {
    headers: { Authorization: "Bearer YOUR_API_KEY" },
  }).then((r) => r.json());
  // full.content may be truncated; use full.download_url for original binary
}`;

    return {
      requestBody,
      responseBody,
      contentResponseBody,
      listResponseBody,
      errorBody,
      rateLimitErrorBody,
      curlRetrieve,
      curlList,
      curlListPaginate,
      curlContent,
      curlDownload,
      curlHealth,
      fetchRetrieve,
      pythonRetrieve,
      pythonList,
      ragPseudo,
      docId,
    };
  }, [origin, kbId, kbName]);
}
