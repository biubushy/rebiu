// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 原文预览 Tab：direct / converted_pdf / download_only 与 JP2 fallback。 */

import { FilePreviewEmbed } from "@eternalheart/react-file-preview";
import "@eternalheart/react-file-preview/style.css";
import "./document-preview.css";
import { useMutation } from "@tanstack/react-query";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import GlassButton from "@/components/glass/GlassButton";
import BlobImagePreview from "@/components/glass/DocumentPreview/BlobImagePreview";
import GlassPreviewToolbar from "@/components/glass/DocumentPreview/GlassPreviewToolbar";
import HtmlSandboxPreview from "@/components/glass/DocumentPreview/HtmlSandboxPreview";
import PreviewZoomViewport from "@/components/glass/DocumentPreview/PreviewZoomViewport";
import { usePreviewZoom } from "@/components/glass/DocumentPreview/usePreviewZoom";
import { saveAxiosBlobResponse } from "@/lib/downloadBlob";
import {
  previewRequestHandler,
  shouldPreviewFetchAsBlob,
} from "@/components/glass/DocumentPreview/previewRequestHandler";
import type { PreviewMeta } from "@/components/glass/DocumentPreview/previewTypes";
import { usePreviewWarningLabel } from "@/hooks/useDomainLabels";

interface OriginalPreviewTabProps {
  meta: PreviewMeta;
}

function Warnings({ warnings }: { warnings: string[] }) {
  const warningLabel = usePreviewWarningLabel();
  if (warnings.length === 0) return null;
  return (
    <div className="mb-3 space-y-1">
      {warnings.map((code) => (
        <p
          key={code}
          className="rounded-lg border border-[var(--status-warn)]/30 bg-[var(--status-warn)]/10 px-3 py-2 text-xs text-[var(--status-warn)]"
        >
          {warningLabel(code)}
        </p>
      ))}
    </div>
  );
}

function isJp2(meta: PreviewMeta): boolean {
  return meta.extension.toLowerCase() === ".jp2" || meta.mime_type === "image/jp2";
}

/** 浏览器可直接解码的 raster 图片，用轻量 img 预览并默认铺满容器宽度。 */
function isBrowserNativeImage(meta: PreviewMeta): boolean {
  if (isJp2(meta)) return false;
  const mime = meta.mime_type.toLowerCase();
  return (
    mime === "image/png" ||
    mime === "image/jpeg" ||
    mime === "image/gif" ||
    mime === "image/webp" ||
    mime === "image/bmp" ||
    mime === "image/svg+xml"
  );
}

function isConverterUnavailable(meta: PreviewMeta): boolean {
  return !meta.converter_available || meta.warnings.includes("converter_unavailable");
}

interface DownloadFallbackProps {
  meta: PreviewMeta;
  title: string;
  description: string;
  onDownload: () => void;
  downloading: boolean;
}

function DownloadFallback({
  meta,
  title,
  description,
  onDownload,
  downloading,
}: DownloadFallbackProps) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[480px] flex-col items-center justify-center gap-4 text-center">
      <Warnings warnings={meta.warnings} />
      <p className="text-sm font-medium text-[var(--text-primary)]">{title}</p>
      <p className="max-w-md text-sm text-[var(--text-muted)]">{description}</p>
      <GlassButton type="button" disabled={downloading} onClick={onDownload}>
        {t("documents.docActions.downloadOriginal")}
      </GlassButton>
    </div>
  );
}

interface StableFilePreviewEmbedProps {
  fileUrl: string;
  fileType: string;
  displayName: string;
}

/** 隔离 zoom 状态更新，避免 FilePreviewEmbed / PDF 随拖拽重渲染。 */
const StableFilePreviewEmbed = memo(function StableFilePreviewEmbed({
  fileUrl,
  fileType,
  displayName,
}: StableFilePreviewEmbedProps) {
  return (
    <FilePreviewEmbed
      files={[
        {
          name: displayName,
          url: fileUrl,
          type: fileType,
        },
      ]}
      headless
      theme="dark"
      showDownload={false}
      width="100%"
      height="100%"
      className="h-full min-h-[420px] w-full"
      requestHandler={previewRequestHandler}
      shouldFetchAsBlob={shouldPreviewFetchAsBlob}
    />
  );
});

interface EmbedPreviewPanelProps {
  meta: PreviewMeta;
  fileUrl: string;
  fileType: string;
  /** 工具栏展示名；默认 meta.filename（原生后缀）。 */
  displayName?: string;
  /** 传给 FilePreviewEmbed 的 name；可与展示名不同（如转换预览内部仍用 .pdf）。 */
  embedFileName?: string;
  onDownload: () => void;
  downloading: boolean;
}

function EmbedPreviewPanel({
  meta,
  fileUrl,
  fileType,
  displayName,
  embedFileName,
  onDownload,
  downloading,
}: EmbedPreviewPanelProps) {
  const zoom = usePreviewZoom(undefined, { panMode: "embed-scroll" });
  const toolbarName = displayName ?? meta.filename;
  const embedName = embedFileName ?? toolbarName;

  return (
    <div className="flex min-h-[480px] flex-col">
      <Warnings warnings={meta.warnings} />
      <GlassPreviewToolbar
        filename={toolbarName}
        onDownload={onDownload}
        downloading={downloading}
        zoom={zoom}
      />
      <PreviewZoomViewport
        zoom={zoom}
        className="rebiu-embed-preview-shell rebiu-preview-zoom-host rounded-xl border border-[var(--glass-border)]"
        innerClassName="rebiu-original-preview-embed"
      >
        <StableFilePreviewEmbed
          fileUrl={fileUrl}
          fileType={fileType}
          displayName={embedName}
        />
      </PreviewZoomViewport>
    </div>
  );
}

interface Jp2ImagePreviewProps {
  meta: PreviewMeta;
  onDownload: () => void;
  downloading: boolean;
}

function Jp2ImagePreview({ meta, onDownload, downloading }: Jp2ImagePreviewProps) {
  const { t } = useTranslation();
  return (
    <BlobImagePreview
      meta={meta}
      onDownload={onDownload}
      downloading={downloading}
      queryKey="jp2-preview"
      loadFailedTitle={t("preview.jp2FailedTitle")}
      loadFailedDescription={t("preview.jp2FailedDesc")}
    />
  );
}

export default function OriginalPreviewTab({ meta }: OriginalPreviewTabProps) {
  const { t } = useTranslation();
  const downloadMutation = useMutation({
    mutationFn: async () => api.get(meta.endpoints.download, { responseType: "blob" }),
    onSuccess: (res) => {
      saveAxiosBlobResponse(res, meta.filename);
    },
  });

  const onDownload = () => downloadMutation.mutate();
  const downloading = downloadMutation.isPending;

  if (meta.original_mode === "download_only") {
    return (
      <DownloadFallback
        meta={meta}
        title={t("preview.tooLargeTitle")}
        description={t("preview.tooLargeDesc")}
        onDownload={onDownload}
        downloading={downloading}
      />
    );
  }

  if (meta.original_mode === "converted_pdf") {
    if (isConverterUnavailable(meta) || !meta.endpoints.preview_pdf) {
      return (
        <DownloadFallback
          meta={meta}
          title={t("preview.gotenbergDownTitle")}
          description={t("preview.gotenbergDownDesc")}
          onDownload={onDownload}
          downloading={downloading}
        />
      );
    }

    // 工具栏显示原生后缀；embed 内部 name 仍用 .pdf，确保按 PDF 渲染。
    const embedPdfName = meta.filename.replace(/\.[^.]+$/, "") + ".pdf";
    return (
      <EmbedPreviewPanel
        meta={meta}
        fileUrl={meta.endpoints.preview_pdf}
        fileType="application/pdf"
        displayName={meta.filename}
        embedFileName={embedPdfName}
        onDownload={onDownload}
        downloading={downloading}
      />
    );
  }

  if (meta.original_mode === "html_sandbox") {
    return (
      <HtmlSandboxPreview meta={meta} onDownload={onDownload} downloading={downloading} />
    );
  }

  if (isJp2(meta)) {
    return <Jp2ImagePreview meta={meta} onDownload={onDownload} downloading={downloading} />;
  }

  if (isBrowserNativeImage(meta)) {
    return (
      <BlobImagePreview
        meta={meta}
        onDownload={onDownload}
        downloading={downloading}
        queryKey="direct-image-preview"
        loadFailedTitle={t("preview.imageFailedTitle")}
        loadFailedDescription={t("preview.imageFailedDesc")}
      />
    );
  }

  return (
    <EmbedPreviewPanel
      meta={meta}
      fileUrl={meta.endpoints.download}
      fileType={meta.mime_type}
      onDownload={onDownload}
      downloading={downloading}
    />
  );
}
