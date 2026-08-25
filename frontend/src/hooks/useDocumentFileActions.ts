// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 文档文件级操作：下载、重索引、删除（网格菜单与详情页共用）；替换由上传模态框承担。 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import type { DocumentRecord } from "@/components/glass/DocumentDetailModal";
import { useToast } from "@/components/glass/GlassToast";
import { saveAxiosBlobResponse } from "@/lib/downloadBlob";
import { invalidateKbDocumentCaches } from "@/lib/invalidateKbDocumentCaches";

export interface UseDocumentFileActionsOptions {
  onChanged?: () => void;
}

function apiErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "response" in error) {
    const data = (error as { response?: { data?: unknown } }).response?.data;
    if (data && typeof data === "object" && "detail" in data) {
      const detail = (data as { detail: unknown }).detail;
      if (typeof detail === "string") return detail;
      if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg);
    }
  }
  return fallback;
}

export function documentActionCapabilities(doc: DocumentRecord) {
  const isProcessing = ["parsing", "chunking", "embedding"].includes(doc.status);
  const canEdit = !isProcessing;
  const canReindex = doc.status === "ready";
  return { isProcessing, canEdit, canReindex };
}

export function useDocumentFileActions(
  kbId: string,
  doc: DocumentRecord,
  options: UseDocumentFileActionsOptions = {},
) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { onChanged } = options;
  const { canEdit, canReindex } = documentActionCapabilities(doc);

  const notifyChanged = () => {
    onChanged?.();
    void invalidateKbDocumentCaches(queryClient, kbId);
  };

  const downloadMutation = useMutation({
    mutationFn: async () =>
      api.get(`/admin/knowledge-bases/${kbId}/documents/${doc.id}/download`, {
        responseType: "blob",
      }),
    onSuccess: (res) => {
      saveAxiosBlobResponse(res, doc.filename);
    },
    onError: (err) => toast.error(apiErrorMessage(err, t("documents.docActions.downloadFailed"))),
  });

  const reindexMutation = useMutation({
    mutationFn: async () =>
      api.post(`/admin/knowledge-bases/${kbId}/documents/${doc.id}/reindex`),
    onSuccess: (res) => {
      toast.success(res.data.message ?? t("documents.docActions.reindexSubmitted"));
      notifyChanged();
    },
    onError: (err) => toast.error(apiErrorMessage(err, t("documents.docActions.reindexFailed"))),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => api.delete(`/admin/knowledge-bases/${kbId}/documents/${doc.id}`),
    onSuccess: () => {
      toast.success(t("documents.docActions.deleted"));
      notifyChanged();
    },
    onError: () => toast.error(t("toast.deleteFailed")),
  });

  return {
    canEdit,
    canReindex,
    deleteOpen,
    setDeleteOpen,
    download: () => downloadMutation.mutate(),
    reindex: () => reindexMutation.mutate(),
    confirmDelete: () => deleteMutation.mutate(),
    isDownloading: downloadMutation.isPending,
    isReindexing: reindexMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
