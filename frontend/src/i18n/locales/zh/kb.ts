// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  list: {

    title: "知识库",

    subtitle: "管理知识库与文档入口",

    create: "新建知识库",

    createModal: "新建知识库",

    editModal: "编辑知识库",

    deleteTitle: "删除知识库",

    deleteDescription:

      "确定删除知识库 <strong>{{name}}</strong>？此操作不可撤销，关联文档与索引将被移除。",

    created: "知识库已创建",

    updated: "知识库信息已更新",

    deleted: "知识库已删除",

    namePlaceholder: "例如：产品文档库",

    editNamePlaceholder: "知识库名称",

    descriptionOptional: "可选",

    descriptionClearHint: "可选；留空可清除描述",

    emptyTitle: "还没有知识库",

    emptyDescription: "创建第一个知识库，开始上传文档并构建检索索引。",

    emptyCta: "创建第一个知识库",

  },

  subNav: {

    documents: "文档",

    apiKeys: "API Key",

    apiGuide: "调用指南",

    aria: "知识库子页面",

  },

  tile: {

    actionsAria: "知识库 {{name}} 操作",

    documentCount: "{{ready}}/{{total}} 就绪",

    editInfo: "编辑信息",

    deleteKb: "删除知识库",

    stats: "文档 {{total}} · 就绪 {{ready}}",

  },

  openApi: {

    sectionTitle: "对外开放 API",

    sectionHint: "停用后 v1 检索/下载拒绝；管理台仍可上传与索引。重建进行中不可停用。",

    disableMenu: "停用开放 API",

    enableMenu: "启用开放 API",

    disableAction: "停用开放 API",

    enableAction: "启用开放 API",

    disableTitle: "停用开放 API？",

    enableTitle: "启用开放 API？",

    confirmDisable: "确认停用",

    confirmEnable: "确认启用",

    disableDescription:
      "停用后，使用该知识库的 API Key 将无法访问 v1 检索与下载；管理台上传与索引不受影响。知识库：{{name}}",

    enableDescription: "恢复后开放 API 将重新可用。知识库：{{name}}",

    disabledToast: "已停用开放 API",

    enabledToast: "已启用开放 API",

    toggleFailed: "开放 API 状态更新失败",

  },

  browse: {

    folderActions: "文件夹操作",

    deleteFolder: "删除文件夹",

    emptyDir: "此目录为空。点击右上角「上传」添加文档。",

    selectFolder: "选中文件夹 {{name}}",

    selectDoc: "选中文档 {{name}}",

    sort: "排序",

    sortFields: {

      filename: "文件名",

      updated_at: "更新时间",

      file_size_bytes: "大小",

    },

    batchSelected: "已选 {{count}} 项",

    selectAllPage: "全选本页",

    clearSelection: "取消选择",

    batchDelete: "批量删除",

    batchDownload: "批量下载",

    batchMove: "批量移动",

    batchDragHint: "拖动选中项到目标文件夹，或使用「批量移动」",

    folderReadyRatio: "{{ready}}/{{total}} 就绪",

    rename: "重命名",

    deleteFolderMenu: "删除文件夹",

  },

  query: {

    filtersTitle: "筛选条件",

    collapseFilters: "折叠筛选面板",

    closeFilters: "关闭筛选",

    status: "状态",

    fileType: "文件类型",

    updatedFrom: "更新日期起",

    updatedTo: "更新日期止",

    createdFrom: "创建日期起",

    createdTo: "创建日期止",

    sizeMin: "最小大小（字节）",

    sizeMax: "最大大小（字节）",

    searchModeAria: "搜索方式",

    searchKeyword: "文件名",

    searchSemantic: "语义",

    placeholderKeyword: "搜索文件名或路径…",

    placeholderSemantic: "搜索正文语义（不含文件名匹配）…",

    searching: "搜索中…",

    selectRow: "选择 {{name}}",

    selectAllPage: "全选当前页",

    colFilename: "文件名",

    colPath: "路径",

    colStatus: "状态",

    colSize: "大小",

    colUpdated: "更新时间",

    colSemantic: "语义片段",

    tier: "Tier",

    pageSummary: "共 {{total}} 条 · 第 {{page}} 页（每页 {{pageSize}}）",

    noMatches: "无匹配结果（共 {{total}} 条）",

    chunkLine: "分块 {{index}} · 相关度 {{score}}",

    semanticChunksHint: "共 {{count}} 个命中分块 · 点击查看",

    removeChip: "移除 {{label}}",

    semanticModalTitle: "语义命中 · {{filename}}",

    semanticEmpty: "暂无分块内容",

    semanticAlert: "语义检索走 POST /query；大体量库可能较慢。",

    semanticDegraded:
      "语义搜索暂时不可用，请稍后重试或检查系统配置中的 Embedding / Qdrant。",

    semanticUnavailable: "当前知识库未就绪语义索引，无法进行语义搜索。",

    scopeSubtree: "限定当前子树",

    filtersButton: "筛选",

    search: "搜索",

    clear: "清除",

    limitSubtree: "仅当前目录及子级",

  },

  folderTree: {

    root: "根目录",

    loading: "加载目录…",

    expand: "展开",

    collapse: "折叠",

  },

  breadcrumb: {

    aria: "当前目录",

  },

  upload: {

    title: "上传文档",

    replaceTitle: "替换文件",

    folderBatchTitle: "文件夹上传",

    targetRoot: "（知识库根目录）",

    targetFrom: "（从 <path>{{path}}</path> 起）",

    pathPickerAria: "上传目标路径",

    pathPickerRoot: "（知识库根）",

    subfolderHint: "进入子文件夹（可选）",

    loadingChildren: "加载子目录…",

    loadChildrenFailed: "无法加载目录，请关闭后重试",

    noSubfolders: "当前目录下没有子文件夹，将直接上传到上方所选路径。",

    accepted: "已受理 {{accepted}} 个文件{{skippedPart}}",

    skippedPart: "，跳过 {{skipped}} 个",

    uploadFailed: "上传失败，请重试",

    replaced: "文件已替换，重新索引中",

    replaceSingleOnly: "替换仅支持单个文件，已使用第一个",

    replaceNoFolder: "替换不支持文件夹，请选择单个文件",

    pickFilesFirst: "请先选择文件",

    pickReplaceFile: "请先选择要替换的文件",

    pathMustBeUnderBrowse: "目标路径必须在当前浏览目录之下",

    flattenOn: "文件夹批次：已展平（仅保留文件名）",

    flattenOff: "文件夹批次：保留相对目录结构",

    dropHint: "拖拽文件到此处上传",

    dropHintFolder: "或选择文件 / 文件夹",

    dropHintFiles: "或选择文件",

    selectFiles: "选择文件",

    selectFolder: "选择文件夹",

    dropReplaceTitle: "拖拽新文件到此处",

    dropReplaceSubtitle: "仅支持单个文件",

    confirmReplace: "确认替换",

    startUpload: "开始上传",

    folderPrefix: "目录前缀：{{prefix}}",

    removeFile: "移除 {{name}}",

    rootShort: "根",

    currentDirectory: "当前目录",

    targetFromBrowse: "上传目标（自当前浏览目录 <path>{{path}}</path> 起）",

    replaceIntro:

      "将替换当前文档 <strong>{{name}}</strong>，虚拟路径与文档 ID 不变，替换后将重新索引。",

    replaceFailed: "替换失败",

    folderBatchPrompt:

      "检测到文件夹内多文件，请选择如何写入虚拟目录（相对目标目录 {{target}}）：",

    keepStructure: "保留目录结构",

    flattenToCurrent: "展平到当前目录",

    pendingSummary: "待上传 {{count}} 个文件（{{size}}）",

    clearPending: "清空",

  },

  createFolder: {

    title: "创建文件夹",

    hint: "将在当前目录下新建空文件夹，之后可直接上传文件到其中。",

    nameLabel: "文件夹名称",

    namePlaceholder: "例如 reports",

    errEmpty: "请输入文件夹名称",

    errSeparator: "名称不能包含路径分隔符",

    errInvalid: "名称无效",

    errDot: "不能以 . 开头的保留名称",

    errExists: "该位置已存在同名文件夹",

    errBadPath: "目标路径无效",

    created: "文件夹已创建",

  },

  retrieval: {

    title: "库级检索配置",

    titleWithName: "{{name}} · 检索覆盖",

    saved: "知识库检索配置已保存",

    saveFailed: "保存失败",

    maxReturnBytes: "最大返回字节数",

    useGlobalHint:

      "勾选「使用全局默认」则跟随系统配置；取消勾选可为本库单独设定。修改 chunk 相关项可能触发索引重建。",

    useGlobalLabel: "{{label}} · 使用全局（{{value}}）",

  },

  indexTasks: {

    title: "文档索引进度",

    panelHint:
      "按文档状态查看本库索引进度（待处理 / 处理中 / 失败 / 就绪）。数据来自文档列表 API，不是后台 /admin/tasks 任务队列。",

    limitSubtree: "仅当前目录及子级",

    detail: "详情",

    resume: "续跑",

    tabCount: "{{label}} · {{count}} 项",

    subtreeHint: "（在子目录中浏览时可启用）",

    noDocs: "暂无文档",

    scopeOnly: "仅当前目录及子文件夹",

    itemCount: "{{label}} · {{count}} 项",

    groups: {

      pending: "待处理",

      processing: "处理中",

      failed: "失败",

      ready: "就绪",

    },

  },

  defaultName: "知识库",

} as const;

