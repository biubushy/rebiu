// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  title: "Documents",

  subtitle: "Browse virtual folders; share and restore via URL path",

  invalidPath: "Invalid path parameter ({{path}}). Return to root via breadcrumb.",

  tree: "Folders",

  treeDrawerTitle: "Folders",

  closeTree: "Close folder tree",

  foldersTab: "Folders",

  backToBrowse: "Back to folder browse",

  retrievalSettings: "Retrieval settings",

  indexTasks: "Indexing progress",

  createFolder: "Create folder",

  upload: "Upload",

  perPageSummary: "{{perPage}} per page · {{total}} files total",

  migrateDone: "Path migration finished ({{total}} items)",

  migrateFailed: "Path migration failed",

  migrateTimeout: "Path migration timed out; refresh later",

  movedDoc: "Document moved",

  moveFailed: "Move failed",

  batchDeleteSummary: "Deleted {{files}} documents{{folderPart}}",

  batchDeleteFolderPart: ", plus {{count}} inside folders",

  batchDeleteFailed: "Batch delete failed",

  downloadStarted: "Started download for {{count}} files",

  batchDownloadFailed: "Batch download failed",

  cantMoveThere: "Cannot move into that folder",

  batchMoveSummary: "Moved {{files}} documents and {{folders}} folders",

  renamePrompt: "New folder name",

  renameQueued: "Queued migration for {{total}} items",

  renameDone: "Renamed ({{count}} items)",

  renameFailed: "Rename failed",

  deleteDone: "Deleted {{count}} documents",

  deleteFailed: "Delete failed",

  deleteFolderTitle: "Delete folder",

  deleteFolderBody:

    "Deletes all documents under prefix <strong>{{path}}</strong>. This cannot be undone.",

  batchDeleteTitle: "Batch delete",

  batchDeleteBody:

    "Delete <strong>{{count}}</strong> selected items? Documents and all files inside folders will be removed. This cannot be undone.",

  moveTarget: {
    title: "Choose destination folder",
    hint: "Select a folder in the tree; root is the top level.",
    confirm: "Move here",
    moving: "Moving…",
    batchDescription: "Move {{count}} selected item(s) to the chosen folder.",
  },

  docActions: {

    menuAria: "Document actions",

    downloading: "Downloading…",

    downloadOriginal: "Download original",

    reindexing: "Submitting…",

    reindex: "Re-index",

    move: "Move to…",

    deleteTitle: "Delete document",

    openDetail: "Open details",

    replaceFile: "Replace file",

    deleteMenu: "Delete",

    deleteConfirmHtml:

      "Delete <strong>{{name}}</strong>? Index and original file will be removed.",

    downloadFailed: "Download failed",

    reindexSubmitted: "Re-index submitted",

    reindexFailed: "Re-index failed",

    deleted: "Document deleted",

  },

  detail: {

    tabs: { original: "Original preview", parsed: "Parsed content", details: "Details" },

    updated: "Document updated",

    updateFailed: "Update failed",

    retrySubmitted: "Resume submitted",

    retryFailed: "Retry failed",

    tabUnavailableParsed: "(available after parsing)",

    tabEmpty: "(no content)",

    retryFromStartTitle: "Retry from start",

    retryFromStartBody:

      "Clears saved parse/chunk artifacts and restarts from parsing. Continue?",

    resume: "Resume from checkpoint",

    status: "Status",

    size: "Size",

    updatedAt: "Updated",

    filename: "Filename",

    relativePath: "Relative path",

  },

} as const;

