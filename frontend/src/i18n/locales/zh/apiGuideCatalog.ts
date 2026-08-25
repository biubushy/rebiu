// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {
  query: {
    path_prefix: "过滤 relative_path 前缀；省略或空表示全库",
    page: "页码，≥1",
    page_size: "每页条数，1–100",
    status: "可选，与 Admin 文档 status 枚举一致（如 ready）",
  },
  response: {
    items: "文档 metadata 列表（无正文、无虚拟文件夹）",
    items_document_id: "文档 UUID",
    items_relative_path: "库内逻辑路径",
    items_status: "处理状态",
    total: "符合过滤条件的文档总数",
    page_page_size: "当前分页",
    path_prefix: "服务端规范化后的前缀（若请求中提供）",
  },
  compare: {
    row1cap: "虚拟文件夹 browse",
    row1admin: "Admin GET …/browse",
    row1v1: "不支持",
    row2cap: "当前层文件列表",
    row2admin: "Admin browse files 段",
    row2v1: "不支持",
    row3cap: "前缀下所有文档 metadata",
    row3admin: "部分能力",
    row3v1: "GET /v1/documents",
    row4cap: "语义 chunk 检索",
    row4admin: "Admin query（JWT）",
    row4v1: "POST /v1/retrieve",
    row5cap: "Parsed fulltext 取回",
    row5admin: "Admin 解析预览（JWT）",
    row5v1: "GET /v1/documents/{id}/content",
    row6cap: "原文下载",
    row6admin: "Admin …/download（JWT）",
    row6v1: "GET /v1/documents/{id}/download（API Key）",
  },
} as const;
