// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
export default {
  documentStatus: {
    ready: "Ready",
    pending: "Pending",
    parsing: "Parsing",
    chunking: "Chunking",
    embedding: "Embedding",
    failed: "Failed",
  },
  kbStatus: {
    ready: "Ready",
    rebuilding: "Rebuilding",
    disabled: "Disabled",
    empty: "Empty",
  },
  healthStatus: {
    healthy: "healthy",
    configured: "configured",
    unconfigured: "unconfigured",
    missing: "missing",
  },
  mimeCategory: {
    pdf: "PDF",
    text: "Plain text",
    word: "Word",
    slides: "Slides",
    sheet: "Spreadsheet",
    web: "Web",
    image: "Image",
  },
  filterChip: {
    status: "Status: {{label}}",
    mime: "Type: {{label}}",
    updatedFrom: "Updated ≥ {{date}}",
    updatedTo: "Updated ≤ {{date}}",
    createdFrom: "Created ≥ {{date}}",
    createdTo: "Created ≤ {{date}}",
    sizeMin: "Size ≥ {{bytes}} B",
    sizeMax: "Size ≤ {{bytes}} B",
  },
} as const;
