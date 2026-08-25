// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 文档预览面板：拉取 preview-meta，用户确认后再渲染重型原文预览。 */

import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import OriginalPreviewStartPrompt from "@/components/glass/DocumentPreview/OriginalPreviewStartPrompt";
import OriginalPreviewTab from "@/components/glass/DocumentPreview/OriginalPreviewTab";
import type { PreviewMeta } from "@/components/glass/DocumentPreview/previewTypes";
import { saveAxiosBlobResponse } from "@/lib/downloadBlob";

interface DocumentPreviewPanelProps {
  kbId: string;
  docId: string;
  /** 父级已拉取的 meta，避免重复请求 */
  meta?: PreviewMeta;
  previewStarted: boolean;
  onPreviewStart: () => void;
}

function PreviewSkeleton() {
  return (
    <div className="min-h-[480px] animate-pulse rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/40 p-6">
      <div className="mb-4 h-4 w-1/3 rounded bg-[var(--glass-border)]" />
      <div className="h-[420px] rounded-lg bg-[var(--glass-border)]/60" />
    </div>
  );
}

function isConverterUnavailable(meta: PreviewMeta): boolean {
  return !meta.converter_available || meta.warnings.includes("converter_unavailable");
}

/** 需要 FilePreview / Gotenberg / 沙箱等重型渲染的模式。 */
export function needsHeavyOriginalPreview(meta: PreviewMeta): boolean {
  if (meta.original_mode === "download_only") {
    return false;
  }
  if (meta.original_mode === "converted_pdf") {
    return !isConverterUnavailable(meta) && meta.endpoints.preview_pdf != null;
  }
  return true;
}

export default function DocumentPreviewPanel({
  kbId,
  docId,
  meta: metaFromParent,
  previewStarted,
  onPreviewStart,
}: DocumentPreviewPanelProps) {
  const { t } = useTranslation();
  const { data: fetchedMeta, isLoading, isError, error } = useQuery({
    queryKey: ["preview-meta", kbId, docId],
    queryFn: async () => {
      const res = await api.get<PreviewMeta>(
        `/admin/knowledge-bases/${kbId}/documents/${docId}/preview-meta`,
      );
      return res.data;
    },
    enabled: metaFromParent == null,
  });

  const meta = metaFromParent ?? fetchedMeta;

  const downloadMutation = useMutation({
    mutationFn: async (fallbackFilename: string) => {
      if (!meta) throw new Error("missing meta");
      const res = await api.get(meta.endpoints.download, { responseType: "blob" });
      return { response: res, fallbackFilename };
    },
    onSuccess: ({ response, fallbackFilename }) => {
      saveAxiosBlobResponse(response, fallbackFilename);
    },
  });

  if (metaFromParent == null && isLoading) {
    return <PreviewSkeleton />;
  }

  if (!meta) {
    const message = error instanceof Error ? error.message : t("preview.metaLoadFailed");
    return (
      <div className="flex min-h-[480px] items-center justify-center rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-4 text-sm text-[var(--status-error)]">
        {t("preview.metaLoadFailedPrefix")}
        {message}
      </div>
    );
  }

  if (metaFromParent == null && isError) {
    return (
      <div className="flex min-h-[480px] items-center justify-center rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-4 text-sm text-[var(--status-error)]">
        {t("preview.metaLoadFailedPrefix")}
        {t("preview.metaLoadFailed")}
      </div>
    );
  }

  const onDownload = () => {
    if (meta) downloadMutation.mutate(meta.filename);
  };

  if (!previewStarted && needsHeavyOriginalPreview(meta)) {
    return (
      <OriginalPreviewStartPrompt
        meta={meta}
        onStart={onPreviewStart}
        onDownload={onDownload}
        downloading={downloadMutation.isPending}
      />
    );
  }

  return <OriginalPreviewTab meta={meta} />;
}
