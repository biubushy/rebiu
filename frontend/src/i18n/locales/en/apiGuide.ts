// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

/** API guide UI copy (samples remain in useGuideExamples). */

import retrieve from "./apiGuideRetrieve";
import catalog from "./apiGuideCatalog";
import errors from "./apiGuideErrors";
import panels from "./apiGuidePanels";

export default {

  title: "API guide",

  subtitle: "External v1 API (API Key) for this knowledge base",

  subtitleWithKb: "External v1 API (API Key) for 「{{name}}」— separate from admin JWT APIs",

  navAria: "API guide sections",

  tabs: {

    quickstart: "Quick start",

    retrieve: "Semantic retrieval",

    catalog: "Document catalog",

    download: "Download original",

    errors: "Errors & rate limits",

    rag: "RAG integration",

  },

  yes: "Yes",

  no: "No",

  defaultSystemKb: "System/KB default",

  table: {

    field: "Field",

    type: "Type",

    required: "Required",

    default: "Default",

    note: "Description",

    param: "Parameter",

    http: "HTTP",

    code: "code",

    item: "Item",

    value: "Value",

    capability: "Capability",

    admin: "Admin",

    v1: "v1 API Key",

  },

  retrieve,

  catalog,

  errors,

  panels,

} as const;

