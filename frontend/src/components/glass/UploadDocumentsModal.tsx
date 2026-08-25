// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 上传文档模态框：面包屑点选目标 path + 文件夹结构/展平、GlassDropzone；可切换为单文件替换模式。 */

import { useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { api } from "@/api/client";
import GlassDropzone from "@/components/glass/GlassDropzone";
import GlassModal from "@/components/glass/GlassModal";
import KbUploadPathPicker from "@/components/glass/KbUploadPathPicker";
import PendingUploadPanel from "@/components/glass/PendingUploadPanel";
import { useToast } from "@/components/glass/GlassToast";
import { useDemoMode } from "@/contexts/DemoModeContext";
import GlassButton from "@/components/glass/GlassButton";
import { cn } from "@/lib/utils";
import { interactiveCursor } from "@/components/glass/GlassForm/fieldStyles";

type FileWithRelative = File & { webkitRelativePath?: string };

export interface UploadReplaceTarget {
  docId: string;
  filename: string;
}

export interface UploadDocumentsModalProps {
  kbId: string;
  browsePath: string;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** 设置时为替换模式：无路径选择，仅单文件 */
  replaceTarget?: UploadReplaceTarget | null;
}

function fileHasRelativePath(file: File): boolean {
  return Boolean((file as FileWithRelative).webkitRelativePath);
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

export default function UploadDocumentsModal({
  kbId,
  browsePath,
  open,
  onClose,
  onSuccess,
  replaceTarget = null,
}: UploadDocumentsModalProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const { enabled: demoMode } = useDemoMode();
  const [files, setFiles] = useState<File[]>([]);
  const [selectedPath, setSelectedPath] = useState(browsePath);
  const [flatten, setFlatten] = useState(false);
  const [pendingFolderFiles, setPendingFolderFiles] = useState<File[] | null>(null);

  const isReplaceMode = replaceTarget != null;

  useEffect(() => {
    if (!open) {
      setFiles([]);
      setFlatten(false);
      setPendingFolderFiles(null);
    } else if (!isReplaceMode) {
      setSelectedPath(browsePath);
    }
  }, [open, browsePath, isReplaceMode]);

  const targetPrefix = useMemo(() => selectedPath, [selectedPath]);

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (demoMode) {
        return { data: { accepted: files.length, skipped: 0 } };
      }
      const form = new FormData();
      for (const file of files) {
        const rel = (file as FileWithRelative).webkitRelativePath || file.name;
        form.append("files", file, rel);
      }
      form.append("relative_path", targetPrefix);
      form.append("flatten", flatten ? "true" : "false");
      return api.post(`/admin/knowledge-bases/${kbId}/documents/upload`, form);
    },
    onSuccess: (res) => {
      const accepted = res.data?.accepted ?? 0;
      const skipped = res.data?.skipped ?? 0;
      const skippedPart = skipped
        ? t("kb.upload.skippedPart", { skipped })
        : "";
      toast.success(t("kb.upload.accepted", { accepted, skippedPart }));
      onSuccess();
      onClose();
    },
    onError: () => toast.error(t("kb.upload.uploadFailed")),
  });

  const replaceMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!replaceTarget) throw new Error("missing replace target");
      const form = new FormData();
      form.append("file", file, file.name);
      return api.post(
        `/admin/knowledge-bases/${kbId}/documents/${replaceTarget.docId}/replace`,
        form,
      );
    },
    onSuccess: () => {
      toast.success(t("kb.upload.replaced"));
      onSuccess();
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err, t("kb.upload.replaceFailed"))),
  });

  const busy = uploadMutation.isPending || replaceMutation.isPending;

  const appendFiles = (selected: File[], choiceFlatten: boolean) => {
    setFlatten(choiceFlatten);
    setFiles((prev) => [...prev, ...selected]);
  };

  const setReplaceFile = (selected: File[]) => {
    const file = selected[0];
    if (!file) return;
    if (selected.length > 1) {
      toast.error(t("kb.upload.replaceSingleOnly"));
    }
    setFiles([file]);
  };

  const onDropzoneFiles = (selected: File[]) => {
    if (isReplaceMode) {
      if (selected.some(fileHasRelativePath)) {
        toast.error(t("kb.upload.replaceNoFolder"));
        return;
      }
      setReplaceFile(selected);
      return;
    }
    const isFolderBatch = selected.some(fileHasRelativePath);
    if (isFolderBatch) {
      setPendingFolderFiles(selected);
      return;
    }
    appendFiles(selected, false);
  };

  const targetLabel = targetPrefix || t("kb.upload.targetRoot");

  const pathWithinAnchor =
    !browsePath || selectedPath === browsePath || selectedPath.startsWith(`${browsePath}/`);

  const submit = () => {
    if (!files.length) {
      toast.error(
        isReplaceMode ? t("kb.upload.pickReplaceFile") : t("kb.upload.pickFilesFirst"),
      );
      return;
    }
    if (isReplaceMode) {
      replaceMutation.mutate(files[0]!);
      return;
    }
    if (!pathWithinAnchor) {
      toast.error(t("kb.upload.pathMustBeUnderBrowse"));
      return;
    }
    uploadMutation.mutate();
  };

  return (
    <>
      <GlassModal
        open={open}
        onClose={onClose}
        title={isReplaceMode ? t("kb.upload.replaceTitle") : t("kb.upload.title")}
        size="lg"
        footer={
          <button
            type="button"
            className={cn(
              interactiveCursor,
              "rounded-lg border border-[var(--glass-border)] px-4 py-2 text-sm text-[var(--text-muted)] hover:bg-[var(--glass-bg-hover)]",
            )}
            onClick={onClose}
          >
            {t("actions.close")}
          </button>
        }
      >
        <div className="space-y-4 text-[var(--text-primary)]">
          {isReplaceMode && replaceTarget ? (
            <p className="rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/60 px-3 py-2 text-sm text-[var(--text-muted)]">
              <Trans
                i18nKey="kb.upload.replaceIntro"
                values={{ name: replaceTarget.filename }}
                components={{
                  strong: <span className="font-medium text-[var(--text-primary)]" />,
                }}
              />
            </p>
          ) : (
            <KbUploadPathPicker
              kbId={kbId}
              anchorPath={browsePath}
              selectedPath={selectedPath}
              onSelectedPathChange={setSelectedPath}
            />
          )}
          <GlassDropzone
            disabled={busy}
            allowFolder={!isReplaceMode}
            multiple={!isReplaceMode}
            hintTitle={isReplaceMode ? t("kb.upload.dropReplaceTitle") : undefined}
            hintSubtitle={isReplaceMode ? t("kb.upload.dropReplaceSubtitle") : undefined}
            onFiles={onDropzoneFiles}
          />
          <PendingUploadPanel
            files={files}
            uploading={busy}
            uploadLabel={isReplaceMode ? t("kb.upload.confirmReplace") : t("kb.upload.startUpload")}
            onRemove={(index) => setFiles((prev) => prev.filter((_, i) => i !== index))}
            onClear={() => setFiles([])}
            onUpload={submit}
          />
          {!isReplaceMode && files.some(fileHasRelativePath) ? (
            <p className="text-xs text-[var(--text-muted)]">
              {flatten ? t("kb.upload.flattenOn") : t("kb.upload.flattenOff")}
            </p>
          ) : null}
        </div>
      </GlassModal>

      {!isReplaceMode ? (
        <GlassModal
          open={pendingFolderFiles !== null}
          onClose={() => setPendingFolderFiles(null)}
          title={t("kb.upload.folderBatchTitle")}
          closeOnBackdrop={false}
          footer={
            <>
              <button
                type="button"
                className={cn(
                  interactiveCursor,
                  "rounded-lg border border-[var(--glass-border)] px-4 py-2 text-sm text-[var(--text-muted)]",
                )}
                onClick={() => setPendingFolderFiles(null)}
              >
                {t("actions.cancel")}
              </button>
            </>
          }
        >
          <p className="mb-4 text-sm text-[var(--text-muted)]">
            <Trans
              i18nKey="kb.upload.folderBatchPrompt"
              values={{ target: targetLabel }}
              components={{
                target: <span className="font-mono text-[var(--text-primary)]" />,
              }}
            />
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <GlassButton
              type="button"
              className="flex-1"
              onClick={() => {
                if (pendingFolderFiles) {
                  appendFiles(pendingFolderFiles, false);
                }
                setPendingFolderFiles(null);
              }}
            >
              {t("kb.upload.keepStructure")}
            </GlassButton>
            <GlassButton
              type="button"
              className="flex-1"
              onClick={() => {
                if (pendingFolderFiles) {
                  appendFiles(pendingFolderFiles, true);
                }
                setPendingFolderFiles(null);
              }}
            >
              {t("kb.upload.flattenToCurrent")}
            </GlassButton>
          </div>
        </GlassModal>
      ) : null}
    </>
  );
}
