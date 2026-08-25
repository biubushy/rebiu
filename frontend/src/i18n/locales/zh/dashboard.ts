// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
export default {
  title: "仪表盘",
  subtitle: "系统状态与组件健康概览",
  subtitleWithRefresh: "系统状态与组件健康概览 · 每 10 秒自动刷新",
  indexProgressTitle: "文档索引进度",
  indexProgressHint:
    "以下计数来自全库文档状态（pending / 解析·切片·向量化 / 24h 内失败），与后台 IndexTask 单文档行无关。",
  stats: {
    queued: "待处理文档",
    queuedHint: "全库 status=pending 的文档数",
    running: "索引进行中",
    runningHint: "全库处于 parsing、chunking 或 embedding 的文档数",
    failed24h: "24h 失败文档",
    failed24hHint: "过去 24 小时内标记为 failed 的文档数",
    kbRebuildActive: "KB 重建任务",
    kbRebuildActiveHint: "进行中的全库重建 IndexTask（kb_rebuild）数量",
    rebuildingKb: "重建中知识库",
    rebuildingKbHint: "status=rebuilding 的知识库数量",
  },
  componentsTitle: "组件健康",
  noComponentData: "暂无组件数据",
  kbOverviewTitle: "知识库概览",
  kbStats: {
    total: "总数",
    ready: "就绪",
    rebuilding: "重建中",
    empty: "空库",
    disabled: "禁用",
  },
  mineruQueuedTasks: "排队任务 {{count}}",
} as const;
