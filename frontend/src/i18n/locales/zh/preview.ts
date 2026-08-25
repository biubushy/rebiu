// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  zoomAria: "预览缩放",

  zoomOut: "缩小",

  zoomIn: "放大",

  zoomReset: "重置缩放",

  copyParsed: "复制解析内容",

  copyParsedDone: "已复制解析内容",

  copyFailed: "复制失败",

  noParsed: "暂无解析全文",

  loadParsedFailed: "无法加载解析内容",

  charSummary: "已显示 {{shown}} 字符{{totalPart}}",

  charTotalPart: " / 共 {{total}} 字符",

  emptyContent: "空内容",

  parsedFullAria: "解析文档全文",

  jp2FailedTitle: "浏览器无法预览此 JP2 图片",

  jp2FailedDesc:

    "当前浏览器不支持 JPEG 2000 原生显示。请下载原文查看，或在「解析内容」Tab 阅读提取文本。",

  tooLargeTitle: "文件过大",

  tooLargeDesc: "文件超过 100MB，不提供在线预览。请下载原文查看。",

  gotenbergDownTitle: "文档转换服务不可用",

  gotenbergDownDesc:

    "Legacy Office 格式（.doc / .ppt / .xls）需要 Gotenberg 转换后才能在线预览。请下载原文查看，或联系管理员启用转换服务。",

  imageFailedTitle: "图片加载失败",

  imageFailedDesc: "无法加载图片预览。请下载原文查看，或在「解析内容」Tab 阅读提取文本。",

  modes: {

    convertedPdf: "Office 转 PDF 预览",

    htmlSandbox: "HTML 沙箱预览",

    direct: "原文直接预览",

    default: "原文预览",

  },

  downloading: "下载中…",

  download: "下载",

  htmlLoadFailed: "无法加载 HTML",

  htmlTitle: "HTML 预览：{{filename}}",

  htmlSandboxHint: "已在隔离沙箱中渲染，脚本与表单提交已被禁用。",

  htmlLoadFailedPrefix: "HTML 预览加载失败：",

  metaLoadFailed: "无法加载预览信息",

  metaLoadFailedPrefix: "预览加载失败：",

  cardStatusHint: "{{label}} · 点击查看",

  statusInProgress: "{{label}}…",

  startPrompt: {

    resourceHint:

      "原文预览可能下载并渲染较大文件，消耗浏览器与服务器资源。点击下方按钮后再开始加载。",

    start: "开始预览",

  },

  parsed: {

    emptyExtended: "文档已索引完成，但未找到 fulltext 文件。可尝试重新索引或检查解析产物。",

    loadFailedPrefix: "解析内容加载失败：",

    truncatedHint:

      "内容已按系统上限截断（当前上限 {{max}} 字符）。可在「系统配置 → 预览」中调整 preview_parsed_max_chars，保存后重新打开文档生效。",

    fulltextEmpty: "fulltext 文件为空",

  },

  warnings: {

    file_large: "文件较大，预览可能较慢",

    converter_unavailable: "文档转换服务不可用，legacy 格式请下载查看",

  },

} as const;

