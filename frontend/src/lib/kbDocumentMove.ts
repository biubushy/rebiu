// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Admin 文档路径移动 API 封装。 */
import { api } from "@/api/client";
import { joinKbPath } from "@/lib/kbPath";

export async function moveDocument(
  kbId: string,
  docId: string,
  relativePath: string,
  filename?: string,
) {
  const res = await api.post(`/admin/knowledge-bases/${kbId}/documents/${docId}/move`, {
    relative_path: relativePath,
    filename,
  });
  return res.data;
}

export async function moveDocumentToFolder(
  kbId: string,
  docId: string,
  filename: string,
  folderPath: string,
) {
  const relativePath = joinKbPath(folderPath, filename);
  return moveDocument(kbId, docId, relativePath, filename);
}

export async function movePrefix(kbId: string, sourcePrefix: string, targetPrefix: string) {
  const res = await api.post(`/admin/knowledge-bases/${kbId}/documents/move-prefix`, {
    source_prefix: sourcePrefix,
    target_prefix: targetPrefix,
  });
  return res.data as
    | { mode: "sync"; updated_count: number; documents: string[] }
    | { mode: "async"; job_id: string; total: number };
}

export async function getPathMigrationJob(kbId: string, jobId: string) {
  const res = await api.get<{
    job_id: string;
    status: string;
    processed: number;
    total: number;
    error_message: string | null;
  }>(`/admin/knowledge-bases/${kbId}/documents/move-prefix/${encodeURIComponent(jobId)}`);
  return res.data;
}

export async function deleteByPrefix(kbId: string, prefix: string) {
  const res = await api.delete(`/admin/knowledge-bases/${kbId}/documents/by-prefix`, {
    params: { prefix, confirm: true },
  });
  return res.data;
}

export async function renameFolderPrefix(kbId: string, folderPath: string, newName: string) {
  const parent = folderPath.includes("/") ? folderPath.replace(/\/[^/]+$/, "") : "";
  const target = joinKbPath(parent, newName);
  return movePrefix(kbId, folderPath, target);
}
