// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 浏览网格批量选择与移动辅助。 */

import type { DocumentRecord } from "@/components/glass/DocumentDetailModal";
import { api } from "@/api/client";
import { joinKbPath } from "@/lib/kbPath";
import { saveAxiosBlobResponse } from "@/lib/downloadBlob";
import { deleteByPrefix, moveDocumentToFolder, movePrefix } from "@/lib/kbDocumentMove";
import type { BrowseFolderEntry } from "@/types/kbBrowse";

type MovePrefixResult = Awaited<ReturnType<typeof movePrefix>>;

export interface KbBrowseSelectionState {
  fileIds: Set<string>;
  folderPaths: Set<string>;
}

export function emptySelection(): KbBrowseSelectionState {
  return { fileIds: new Set(), folderPaths: new Set() };
}

export function selectionCount(state: KbBrowseSelectionState): number {
  return state.fileIds.size + state.folderPaths.size;
}

export function isInvalidFolderDrop(sourceFolderPath: string, targetFolderPath: string): boolean {
  if (sourceFolderPath === targetFolderPath) {
    return true;
  }
  if (targetFolderPath.startsWith(`${sourceFolderPath}/`)) {
    return true;
  }
  return false;
}

export function resolveBatchMoveSet(
  activeType: "file" | "folder-item",
  activeFileId: string | null,
  activeFolderPath: string | null,
  selection: KbBrowseSelectionState,
): { fileIds: string[]; folderPaths: string[] } {
  const activeInSelection =
    activeType === "file"
      ? activeFileId != null && selection.fileIds.has(activeFileId)
      : activeFolderPath != null && selection.folderPaths.has(activeFolderPath);

  const hasMulti = selectionCount(selection) > 1;
  if (activeInSelection && hasMulti) {
    return {
      fileIds: [...selection.fileIds],
      folderPaths: [...selection.folderPaths],
    };
  }
  if (activeType === "file" && activeFileId) {
    return { fileIds: [activeFileId], folderPaths: [] };
  }
  if (activeType === "folder-item" && activeFolderPath) {
    return { fileIds: [], folderPaths: [activeFolderPath] };
  }
  return { fileIds: [], folderPaths: [] };
}

export async function batchMoveToFolder(
  kbId: string,
  files: DocumentRecord[],
  folders: BrowseFolderEntry[],
  targetFolderPath: string,
  onAsyncJob?: (jobId: string) => void | Promise<void>,
): Promise<{ movedFiles: number; movedFolders: number }> {
  let movedFiles = 0;
  let movedFolders = 0;

  for (const doc of files) {
    await moveDocumentToFolder(kbId, doc.id, doc.filename, targetFolderPath);
    movedFiles += 1;
  }

  for (const folder of folders) {
    if (isInvalidFolderDrop(folder.path, targetFolderPath)) {
      continue;
    }
    const newPrefix = joinKbPath(targetFolderPath, folder.name);
    if (newPrefix === folder.path) {
      continue;
    }
    const result: MovePrefixResult = await movePrefix(kbId, folder.path, newPrefix);
    movedFolders += 1;
    if (result.mode === "async" && onAsyncJob) {
      await onAsyncJob(result.job_id);
    }
  }

  return { movedFiles, movedFolders };
}

export async function batchDeleteSelection(
  kbId: string,
  files: DocumentRecord[],
  folders: BrowseFolderEntry[],
): Promise<{ deletedFiles: number; deletedFolderDocuments: number }> {
  for (const doc of files) {
    await api.delete(`/admin/knowledge-bases/${kbId}/documents/${doc.id}`);
  }

  let deletedFolderDocuments = 0;
  for (const folder of folders) {
    const result = await deleteByPrefix(kbId, folder.path);
    deletedFolderDocuments += result.deleted_count ?? 0;
  }

  return { deletedFiles: files.length, deletedFolderDocuments };
}

/** 顺序下载所选文档（浏览器逐文件保存）。 */
export async function batchDownloadFiles(kbId: string, files: DocumentRecord[]): Promise<void> {
  for (const doc of files) {
    const res = await api.get(`/admin/knowledge-bases/${kbId}/documents/${doc.id}/download`, {
      responseType: "blob",
    });
    saveAxiosBlobResponse(res, doc.filename);
  }
}
