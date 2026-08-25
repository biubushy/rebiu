// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {
  query: {
    path_prefix: "Filter relative_path prefix; omit or empty for entire KB",
    page: "Page number, ≥1",
    page_size: "Page size, 1–100",
    status: "Optional; same as Admin document status enum (e.g. ready)",
  },
  response: {
    items: "Document metadata list (no body text, no virtual folders)",
    items_document_id: "Document UUID",
    items_relative_path: "Logical path in the KB",
    items_status: "Processing status",
    total: "Total documents matching filters",
    page_page_size: "Current pagination",
    path_prefix: "Normalized prefix from server (when provided in request)",
  },
  compare: {
    row1cap: "Virtual folder browse",
    row1admin: "Admin GET …/browse",
    row1v1: "Not supported",
    row2cap: "Current-level file list",
    row2admin: "Admin browse files segment",
    row2v1: "Not supported",
    row3cap: "All document metadata under prefix",
    row3admin: "Partial capability",
    row3v1: "GET /v1/documents",
    row4cap: "Semantic chunk search",
    row4admin: "Admin query (JWT)",
    row4v1: "POST /v1/retrieve",
    row5cap: "Parsed fulltext fetch",
    row5admin: "Admin parsed preview (JWT)",
    row5v1: "GET /v1/documents/{id}/content",
    row6cap: "Original download",
    row6admin: "Admin …/download (JWT)",
    row6v1: "GET /v1/documents/{id}/download (API Key)",
  },
} as const;
