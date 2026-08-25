// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
export default {
  documentStatus: {
    ready: "就绪",
    pending: "待处理",
    parsing: "解析中",
    chunking: "切片中",
    embedding: "向量化",
    failed: "失败",
  },
  kbStatus: {
    ready: "就绪",
    rebuilding: "重建中",
    disabled: "禁用",
    empty: "空库",
  },
  healthStatus: {
    healthy: "healthy",
    configured: "configured",
    unconfigured: "unconfigured",
    missing: "missing",
  },
  mimeCategory: {
    pdf: "PDF",
    text: "纯文本",
    word: "Word",
    slides: "幻灯片",
    sheet: "表格",
    web: "网页",
    image: "图片",
  },
  filterChip: {
    status: "状态: {{label}}",
    mime: "类型: {{label}}",
    updatedFrom: "更新 ≥ {{date}}",
    updatedTo: "更新 ≤ {{date}}",
    createdFrom: "创建 ≥ {{date}}",
    createdTo: "创建 ≤ {{date}}",
    sizeMin: "大小 ≥ {{bytes}} B",
    sizeMax: "大小 ≤ {{bytes}} B",
  },
} as const;
