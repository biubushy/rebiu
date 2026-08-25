// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

/** 调用指南 UI 文案（示例代码仍在 useGuideExamples）。 */

import retrieve from "./apiGuideRetrieve";
import catalog from "./apiGuideCatalog";
import errors from "./apiGuideErrors";
import panels from "./apiGuidePanels";

export default {

  title: "调用指南",

  subtitle: "外部 v1 API（API Key）接入本知识库",

  subtitleWithKb: "外部 v1 API（API Key）接入「{{name}}」— 与管理端 JWT 接口分离",

  navAria: "调用指南分类",

  tabs: {

    quickstart: "快速开始",

    retrieve: "语义检索",

    catalog: "文档目录",

    download: "下载原文",

    errors: "错误与限流",

    rag: "RAG 集成",

  },

  yes: "是",

  no: "否",

  defaultSystemKb: "系统/KB 默认",

  table: {

    field: "字段",

    type: "类型",

    required: "必填",

    default: "默认",

    note: "说明",

    param: "参数",

    http: "HTTP",

    code: "code",

    item: "项目",

    value: "值",

    capability: "能力",

    admin: "管理端",

    v1: "v1 API Key",

  },

  retrieve,

  catalog,

  errors,

  panels,

} as const;

