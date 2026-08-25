// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  list: {

    title: "Knowledge bases",

    subtitle: "Manage knowledge bases and document entry points",

    create: "New knowledge base",

    createModal: "New knowledge base",

    editModal: "Edit knowledge base",

    deleteTitle: "Delete knowledge base",

    deleteDescription:

      "Delete knowledge base <strong>{{name}}</strong>? This cannot be undone; linked documents and indexes will be removed.",

    created: "Knowledge base created",

    updated: "Knowledge base updated",

    deleted: "Knowledge base deleted",

    namePlaceholder: "e.g. product docs",

    editNamePlaceholder: "Knowledge base name",

    descriptionOptional: "Optional",

    descriptionClearHint: "Optional; leave empty to clear description",

    emptyTitle: "No knowledge bases yet",

    emptyDescription:
      "Create your first knowledge base to upload documents and build search indexes.",

    emptyCta: "Create your first knowledge base",

  },

  subNav: {

    documents: "Documents",

    apiKeys: "API Key",

    apiGuide: "API guide",

    aria: "Knowledge base sub-pages",

  },

  tile: {

    actionsAria: "Knowledge base {{name}} actions",

    documentCount: "{{ready}}/{{total}} ready",

    editInfo: "Edit details",

    deleteKb: "Delete knowledge base",

    stats: "{{total}} documents · {{ready}} ready",

  },

  openApi: {

    sectionTitle: "Public API access",

    sectionHint:
      "When disabled, v1 retrieve/download are rejected; admin upload and indexing still work. Cannot disable while rebuilding.",

    disableMenu: "Disable public API",

    enableMenu: "Enable public API",

    disableAction: "Disable public API",

    enableAction: "Enable public API",

    disableTitle: "Disable public API?",

    enableTitle: "Enable public API?",

    confirmDisable: "Disable",

    confirmEnable: "Enable",

    disableDescription:
      "API keys for this knowledge base will be rejected on v1 retrieve/download. Admin upload and indexing are unaffected. KB: {{name}}",

    enableDescription: "Public API access will be restored. KB: {{name}}",

    disabledToast: "Public API disabled",

    enabledToast: "Public API enabled",

    toggleFailed: "Failed to update public API status",

  },

  browse: {

    folderActions: "Folder actions",

    deleteFolder: "Delete folder",

    emptyDir: "This folder is empty. Use Upload in the top-right to add documents.",

    selectFolder: "Select folder {{name}}",

    selectDoc: "Select document {{name}}",

    sort: "Sort",

    sortFields: {

      filename: "Filename",

      updated_at: "Updated",

      file_size_bytes: "Size",

    },

    batchSelected: "{{count}} selected",

    selectAllPage: "Select all on this page",

    clearSelection: "Clear selection",

    batchDelete: "Delete selected",

    batchDownload: "Download selected",

    batchMove: "Move selected",

    batchDragHint: "Drag onto a folder or use Move selected",

    folderReadyRatio: "{{ready}}/{{total}} ready",

    rename: "Rename",

    deleteFolderMenu: "Delete folder",

  },

  query: {

    filtersTitle: "Filters",

    collapseFilters: "Collapse filter panel",

    closeFilters: "Close filters",

    status: "Status",

    fileType: "File type",

    updatedFrom: "Updated from",

    updatedTo: "Updated to",

    createdFrom: "Created from",

    createdTo: "Created to",

    sizeMin: "Min size (bytes)",

    sizeMax: "Max size (bytes)",

    searchModeAria: "Search mode",

    searchKeyword: "Filename",

    searchSemantic: "Semantic",

    placeholderKeyword: "Search filename or path…",

    placeholderSemantic: "Search body semantics (filename not matched)…",

    searching: "Searching…",

    selectRow: "Select {{name}}",

    selectAllPage: "Select all on page",

    colFilename: "Filename",

    colPath: "Path",

    colStatus: "Status",

    colSize: "Size",

    colUpdated: "Updated",

    colSemantic: "Semantic snippets",

    tier: "Tier",

    pageSummary: "{{total}} total · page {{page}} ({{pageSize}} per page)",

    noMatches: "No matches ({{total}} total)",

    chunkLine: "Chunk {{index}} · score {{score}}",

    semanticChunksHint: "{{count}} matching chunks · click to view",

    removeChip: "Remove {{label}}",

    semanticModalTitle: "Semantic hits · {{filename}}",

    semanticEmpty: "No chunk content",

    semanticAlert: "Semantic search uses POST /query; large libraries may be slow.",

    semanticDegraded:
      "Semantic search is temporarily unavailable. Retry later or check Embedding / Qdrant in system settings.",

    semanticUnavailable:
      "This knowledge base has no ready semantic index; semantic search cannot run.",

    scopeSubtree: "Limit to current subtree",

    filtersButton: "Filters",

    search: "Search",

    clear: "Clear",

    limitSubtree: "Only current directory and below",

  },

  folderTree: {

    root: "Root",

    loading: "Loading folders…",

    expand: "Expand",

    collapse: "Collapse",

  },

  breadcrumb: {

    aria: "Current directory",

  },

  upload: {

    title: "Upload documents",

    replaceTitle: "Replace file",

    folderBatchTitle: "Folder upload",

    targetRoot: "(knowledge base root)",

    targetFrom: "(from <path>{{path}}</path>)",

    pathPickerAria: "Upload target path",

    pathPickerRoot: "(knowledge base root)",

    subfolderHint: "Enter subfolders (optional)",

    loadingChildren: "Loading subfolders…",

    loadChildrenFailed: "Could not load folders. Close and retry.",

    noSubfolders: "No subfolders here; files upload to the path above.",

    accepted: "Accepted {{accepted}} files{{skippedPart}}",

    skippedPart: ", skipped {{skipped}}",

    uploadFailed: "Upload failed, please retry",

    replaced: "File replaced; re-indexing",

    replaceSingleOnly: "Replace supports one file only; using the first",

    replaceNoFolder: "Replace does not support folders; pick a single file",

    pickFilesFirst: "Select files first",

    pickReplaceFile: "Select a file to replace first",

    pathMustBeUnderBrowse: "Target path must stay under the current browse directory",

    flattenOn: "Folder batch: flattened (filenames only)",

    flattenOff: "Folder batch: keeps relative folder structure",

    dropHint: "Drop files here to upload",

    dropHintFolder: "or pick files / folders",

    dropHintFiles: "or pick files",

    selectFiles: "Choose files",

    selectFolder: "Choose folder",

    dropReplaceTitle: "Drop new file here",

    dropReplaceSubtitle: "Single file only",

    confirmReplace: "Confirm replace",

    startUpload: "Start upload",

    folderPrefix: "Directory prefix: {{prefix}}",

    removeFile: "Remove {{name}}",

    rootShort: "root",

    currentDirectory: "Current directory",

    targetFromBrowse: "Upload target (from current browse directory, starting at <path>{{path}}</path>)",

    replaceIntro:

      "Will replace document <strong>{{name}}</strong>; virtual path and document ID stay the same; re-index after replace.",

    replaceFailed: "Replace failed",

    folderBatchPrompt:

      "Multiple files detected in folder. Choose how to write virtual paths (relative to target {{target}}):",

    keepStructure: "Keep folder structure",

    flattenToCurrent: "Flatten to current directory",

    pendingSummary: "Pending upload: {{count}} files ({{size}})",

    clearPending: "Clear list",

  },

  createFolder: {

    title: "Create folder",

    hint: "Creates an empty folder under the current directory; you can upload into it afterward.",

    nameLabel: "Folder name",

    namePlaceholder: "e.g. reports",

    errEmpty: "Enter a folder name",

    errSeparator: "Name cannot contain path separators",

    errInvalid: "Invalid name",

    errDot: "Reserved names cannot start with .",

    errExists: "A folder with this name already exists here",

    errBadPath: "Invalid target path",

    created: "Folder created",

  },

  retrieval: {

    title: "KB retrieval overrides",

    titleWithName: "{{name}} · retrieval overrides",

    saved: "Knowledge base retrieval settings saved",

    saveFailed: "Save failed",

    maxReturnBytes: "Max return bytes",

    useGlobalHint:

      "Check “Use global default” to follow system settings; uncheck to override for this KB. Changing chunk settings may trigger index rebuild.",

    useGlobalLabel: "{{label}} · use global ({{value}})",

  },

  indexTasks: {

    title: "Document indexing progress",

    panelHint:
      "Browse indexing progress for this KB by document status (pending / processing / failed / ready). Data comes from the document list API, not the /admin/tasks job queue.",

    limitSubtree: "Only current directory and below",

    subtreeHint: "(enable while browsing a subdirectory)",

    detail: "Details",

    resume: "Resume",

    tabCount: "{{label}} · {{count}} items",

    noDocs: "No documents",

    scopeOnly: "Current directory and subfolders only",

    itemCount: "{{label}} · {{count}} items",

    groups: {

      pending: "Pending",

      processing: "Processing",

      failed: "Failed",

      ready: "Ready",

    },

  },

  defaultName: "Knowledge base",

} as const;

