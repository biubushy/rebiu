// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 文档详情弹窗：三 Tab（原文预览 / 解析内容 / 文档详情）。 */

import { useMutation, useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import GlassButton from "@/components/glass/GlassButton";
import GlassConfirmDialog from "@/components/glass/GlassConfirmDialog";
import type { DocumentDetailTab, PreviewMeta } from "@/components/glass/DocumentPreview/previewTypes";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import GlassModal from "@/components/glass/GlassModal";
import { GlassEllipsisText } from "@/components/glass/GlassTooltip";
import { useToast } from "@/components/glass/GlassToast";
import { useDocumentStatusLabel } from "@/hooks/useDomainLabels";
import { cn } from "@/lib/utils";

const DocumentPreviewPanel = lazy(
  () => import("@/components/glass/DocumentPreview/DocumentPreviewPanel"),
);

const ParsedContentTab = lazy(
  () => import("@/components/glass/DocumentPreview/ParsedContentTab"),
);

export interface DocumentRecord {
  id: string;
  knowledge_base_id: string;
  relative_path: string;
  filename: string;
  content_hash: string;
  mime_type: string;
  file_size_bytes: number;
  status: string;
  error_message?: string | null;
  created_at: string;
  updated_at: string;
}

interface DocumentDetailModalProps {
  kbId: string;
  doc: DocumentRecord | null;
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
}

const TABS: DocumentDetailTab[] = ["original", "parsed", "details"];

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusClass(status: string) {
  if (status === "ready") return "text-[var(--status-ok)]";
  if (status === "failed") return "text-[var(--status-error)]";
  return "text-[var(--status-warn)]";
}

function PreviewTabFallback() {
  return (
    <div className="min-h-[480px] animate-pulse rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/40" />
  );
}

function parsedMetaReady(meta: PreviewMeta | undefined): meta is PreviewMeta & {
  endpoints: { parsed_text: string };
} {
  return meta != null && meta.endpoints.parsed_text != null;
}

export default function DocumentDetailModal({
  kbId,
  doc,
  open,
  onClose,
  onChanged,
}: DocumentDetailModalProps) {
  const { t } = useTranslation();
  const statusLabel = useDocumentStatusLabel();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<DocumentDetailTab>("original");
  const [filename, setFilename] = useState("");
  const [relativePath, setRelativePath] = useState("");
  const [retryScratchOpen, setRetryScratchOpen] = useState(false);
  const [originalPreviewStarted, setOriginalPreviewStarted] = useState(false);

  useEffect(() => {
    if (doc) {
      setFilename(doc.filename);
      setRelativePath(doc.relative_path);
    }
  }, [doc]);

  useEffect(() => {
    if (open) {
      setActiveTab("original");
      setOriginalPreviewStarted(false);
    }
  }, [open, doc?.id]);

  const patchMutation = useMutation({
    mutationFn: async () =>
      api.patch(`/admin/knowledge-bases/${kbId}/documents/${doc!.id}`, {
        filename,
        relative_path: relativePath,
      }),
    onSuccess: () => {
      toast.success(t("documents.detail.updated"));
      onChanged();
      onClose();
    },
    onError: () => toast.error(t("documents.detail.updateFailed")),
  });

  const retryMutation = useMutation({
    mutationFn: async (fromScratch: boolean) =>
      api.post(`/admin/knowledge-bases/${kbId}/documents/${doc!.id}/retry`, null, {
        params: { from_scratch: fromScratch },
      }),
    onSuccess: (res) => {
      toast.success(res.data.message ?? t("documents.detail.retrySubmitted"));
      onChanged();
      onClose();
    },
    onError: () => toast.error(t("documents.detail.retryFailed")),
  });

  const { data: previewMeta } = useQuery({
    queryKey: ["preview-meta", kbId, doc?.id],
    queryFn: async () => {
      const res = await api.get<PreviewMeta>(
        `/admin/knowledge-bases/${kbId}/documents/${doc!.id}/preview-meta`,
      );
      return res.data;
    },
    enabled: open && doc != null,
  });

  if (!doc) {
    return null;
  }

  const isProcessing = ["parsing", "chunking", "embedding"].includes(doc.status);
  const canEdit = !isProcessing;
  const canRetry = doc.status === "failed" || doc.status === "pending";

  const parsedTabState = previewMeta?.parsed_tab;
  const parsedDisabled =
    parsedTabState != null ? parsedTabState === "disabled" : doc.status !== "ready";
  const parsedTabHint =
    parsedTabState === "disabled" && doc.status !== "ready"
      ? t("documents.detail.tabUnavailableParsed")
      : parsedTabState === "empty"
        ? t("documents.detail.tabEmpty")
        : null;

  const onSave = (event: FormEvent) => {
    event.preventDefault();
    patchMutation.mutate();
  };

  return (
    <>
      <GlassModal
        open={open}
        onClose={onClose}
        title={doc.filename}
        size="preview"
        contentClassName={activeTab === "original" ? "text-[var(--text-primary)]" : undefined}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="px-4 py-2 text-sm" onClick={onClose}>
              {t("actions.close")}
            </button>
            {activeTab === "details" && canEdit ? (
              <button
                type="submit"
                form="doc-detail-form"
                disabled={patchMutation.isPending}
                className="rounded-xl bg-[var(--text-primary)] px-4 py-2 text-sm text-[var(--bg-base)] disabled:opacity-60"
              >
                {patchMutation.isPending ? t("saving") : t("actions.save")}
              </button>
            ) : null}
          </div>
        }
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="mb-4 flex shrink-0 flex-wrap gap-1 border-b border-[var(--glass-border)] pb-2">
            {TABS.map((tabId) => {
              const isParsedTab = tabId === "parsed";
              const disabled = isParsedTab && parsedDisabled;
              return (
                <button
                  key={tabId}
                  type="button"
                  disabled={disabled}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm transition-colors",
                    activeTab === tabId
                      ? "bg-[var(--glass-bg)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                    disabled && "cursor-not-allowed opacity-40",
                  )}
                  onClick={() => {
                    if (!disabled) setActiveTab(tabId);
                  }}
                >
                  {t(`documents.detail.tabs.${tabId}`)}
                  {isParsedTab && parsedTabHint ? parsedTabHint : null}
                </button>
              );
            })}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
        {(activeTab === "original" || originalPreviewStarted) ? (
          <div className={cn(activeTab !== "original" && "hidden")} aria-hidden={activeTab !== "original"}>
            <Suspense fallback={<PreviewTabFallback />}>
              <DocumentPreviewPanel
                kbId={kbId}
                docId={doc.id}
                meta={previewMeta}
                previewStarted={originalPreviewStarted}
                onPreviewStart={() => setOriginalPreviewStarted(true)}
              />
            </Suspense>
          </div>
        ) : null}

        <div className={cn(activeTab !== "parsed" && "hidden")} aria-hidden={activeTab !== "parsed"}>
          {parsedMetaReady(previewMeta) ? (
            <Suspense fallback={<PreviewTabFallback />}>
              <ParsedContentTab
                endpoint={previewMeta.endpoints.parsed_text!}
                parsedTab={previewMeta.parsed_tab}
              />
            </Suspense>
          ) : (
            <PreviewTabFallback />
          )}
        </div>

        <div className={cn(activeTab !== "details" && "hidden")} aria-hidden={activeTab !== "details"}>
          <form id="doc-detail-form" className="space-y-4" onSubmit={onSave}>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-[var(--text-muted)]">{t("documents.detail.status")}</p>
                <p className={cn("mt-1 font-medium capitalize", statusClass(doc.status))}>
                  {statusLabel(doc.status)}
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">{t("documents.detail.size")}</p>
                <p className="mt-1 text-[var(--text-primary)]">{formatSize(doc.file_size_bytes)}</p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">MIME</p>
                <GlassEllipsisText text={doc.mime_type} className="mt-1 text-[var(--text-primary)]" />
              </div>
              <div>
                <p className="text-[var(--text-muted)]">{t("documents.detail.updatedAt")}</p>
                <p className="mt-1 text-[var(--text-primary)]">
                  {new Date(doc.updated_at).toLocaleString()}
                </p>
              </div>
            </div>

            <GlassInput
              label={t("documents.detail.filename")}
              value={filename}
              disabled={!canEdit}
              onChange={(e) => setFilename(e.target.value)}
            />
            <GlassInput
              label={t("documents.detail.relativePath")}
              value={relativePath}
              disabled={!canEdit}
              onChange={(e) => setRelativePath(e.target.value)}
            />

            {doc.error_message ? (
              <p className="rounded-lg border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-3 py-2 text-xs text-[var(--status-error)]">
                {doc.error_message}
              </p>
            ) : null}

            {canRetry ? (
              <div className="flex flex-wrap gap-2 pt-2">
                <GlassButton
                  type="button"
                  disabled={retryMutation.isPending}
                  onClick={() => retryMutation.mutate(false)}
                >
                  {t("documents.detail.resume")}
                </GlassButton>
                <GlassButton
                  type="button"
                  variant="ghost"
                  disabled={retryMutation.isPending}
                  onClick={() => setRetryScratchOpen(true)}
                >
                  {t("documents.detail.retryFromStartTitle")}
                </GlassButton>
              </div>
            ) : null}
          </form>
        </div>
          </div>
        </div>
      </GlassModal>

      <GlassConfirmDialog
        open={retryScratchOpen}
        onClose={() => setRetryScratchOpen(false)}
        onConfirm={() => {
          setRetryScratchOpen(false);
          retryMutation.mutate(true);
        }}
        loading={retryMutation.isPending}
        title={t("documents.detail.retryFromStartTitle")}
        confirmLabel={t("actions.confirm")}
        description={t("documents.detail.retryFromStartBody")}
      />
    </>
  );
}
