// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  title: "文档管理",

  subtitle: "按虚拟目录浏览；URL 中的 path 可分享与刷新还原",

  invalidPath: "URL 中的 path 参数无效（{{path}}）。请从面包屑返回根目录。",

  tree: "目录",

  treeDrawerTitle: "目录",

  closeTree: "关闭目录",

  foldersTab: "文件夹",

  backToBrowse: "返回目录浏览",

  retrievalSettings: "检索配置",

  indexTasks: "索引进度",

  createFolder: "创建文件夹",

  upload: "上传",

  perPageSummary: "每页 {{perPage}} 条 · 共 {{total}} 个文件",

  migrateDone: "路径迁移完成（{{total}} 项）",

  migrateFailed: "路径迁移失败",

  migrateTimeout: "路径迁移超时，请稍后刷新",

  movedDoc: "已移动文档",

  moveFailed: "移动失败",

  batchDeleteSummary: "已删除 {{files}} 个文档{{folderPart}}",

  batchDeleteFolderPart: "、文件夹内 {{count}} 个文档",

  batchDeleteFailed: "批量删除失败",

  downloadStarted: "已开始下载 {{count}} 个文件",

  batchDownloadFailed: "批量下载失败",

  cantMoveThere: "无法移动到该文件夹",

  batchMoveSummary: "已移动 {{files}} 个文档、{{folders}} 个文件夹",

  renamePrompt: "新文件夹名称",

  renameQueued: "已排队迁移 {{total}} 项",

  renameDone: "已重命名（{{count}} 项）",

  renameFailed: "重命名失败",

  deleteDone: "已删除 {{count}} 个文档",

  deleteFailed: "删除失败",

  deleteFolderTitle: "删除文件夹",

  deleteFolderBody: "将删除前缀 <strong>{{path}}</strong> 下全部文档，此操作不可撤销。",

  batchDeleteTitle: "批量删除",

  batchDeleteBody:

    "确定删除已选的 <strong>{{count}}</strong> 项？文档与文件夹内全部文件将被移除，此操作不可撤销。",

  moveTarget: {
    title: "选择目标文件夹",
    hint: "点击目录树中的文件夹作为移动目标；根目录表示顶层。",
    confirm: "移动到此",
    moving: "移动中…",
    batchDescription: "将已选的 {{count}} 项移动到所选文件夹。",
  },

  docActions: {

    menuAria: "文档操作",

    downloading: "下载中…",

    downloadOriginal: "下载原文",

    reindexing: "提交中…",

    reindex: "重新索引",

    move: "移动到…",

    deleteTitle: "删除文档",

    openDetail: "打开详情",

    replaceFile: "替换文件",

    deleteMenu: "删除",

    deleteConfirmHtml: "确定删除 <strong>{{name}}</strong>？索引与原文将被移除。",

    downloadFailed: "下载失败",

    reindexSubmitted: "已提交重新索引",

    reindexFailed: "重新索引失败",

    deleted: "文档已删除",

  },

  detail: {

    tabs: { original: "原文预览", parsed: "解析内容", details: "文档详情" },

    updated: "文档信息已更新",

    updateFailed: "更新失败",

    retrySubmitted: "已提交续跑",

    retryFailed: "重试失败",

    tabUnavailableParsed: "（解析完成后可用）",

    tabEmpty: "（无内容）",

    retryFromStartTitle: "从头重试",

    retryFromStartBody: "将清除已保存的解析/切片产物，从解析阶段重新开始。确定继续？",

    resume: "断点续跑",

    status: "状态",

    size: "大小",

    updatedAt: "更新时间",

    filename: "文件名",

    relativePath: "相对路径",

  },

} as const;

