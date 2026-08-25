// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
export default {
  title: "Dashboard",
  subtitle: "System status and component health overview",
  subtitleWithRefresh: "System status and component health overview · refreshes every 10s",
  indexProgressTitle: "Document indexing progress",
  indexProgressHint:
    "Counts reflect document status across all KBs (pending / parse·chunk·embed / failed in 24h), not per-document IndexTask rows.",
  stats: {
    queued: "Pending documents",
    queuedHint: "Documents with status=pending",
    running: "Indexing in progress",
    runningHint: "Documents in parsing, chunking, or embedding",
    failed24h: "Failed (24h)",
    failed24hHint: "Documents marked failed in the last 24 hours",
    kbRebuildActive: "KB rebuild jobs",
    kbRebuildActiveHint: "Active full-KB rebuild IndexTask (kb_rebuild) count",
    rebuildingKb: "KBs rebuilding",
    rebuildingKbHint: "Knowledge bases with status=rebuilding",
  },
  componentsTitle: "Component health",
  noComponentData: "No component data yet",
  kbOverviewTitle: "Knowledge bases overview",
  kbStats: {
    total: "Total",
    ready: "Ready",
    rebuilding: "Rebuilding",
    empty: "Empty",
    disabled: "Disabled",
  },
  mineruQueuedTasks: "Queued tasks {{count}}",
} as const;
