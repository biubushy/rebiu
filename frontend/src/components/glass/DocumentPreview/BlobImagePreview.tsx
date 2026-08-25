// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 通过 blob URL 展示图片：默认铺满宽度并保持原始宽高比。 */

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import GlassPreviewToolbar from "@/components/glass/DocumentPreview/GlassPreviewToolbar";
import PreviewZoomViewport from "@/components/glass/DocumentPreview/PreviewZoomViewport";
import { previewRequestHandler } from "@/components/glass/DocumentPreview/previewRequestHandler";
import type { PreviewMeta } from "@/components/glass/DocumentPreview/previewTypes";
import { usePreviewWarningLabel } from "@/hooks/useDomainLabels";
import { usePreviewZoom } from "@/components/glass/DocumentPreview/usePreviewZoom";

interface BlobImagePreviewProps {
  meta: PreviewMeta;
  onDownload: () => void;
  downloading: boolean;
  queryKey: string;
  loadFailedTitle: string;
  loadFailedDescription: string;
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

export default function BlobImagePreview({
  meta,
  onDownload,
  downloading,
  queryKey,
  loadFailedTitle,
  loadFailedDescription,
}: BlobImagePreviewProps) {
  const { t } = useTranslation();
  const [imgFailed, setImgFailed] = useState(false);
  const zoom = usePreviewZoom();

  const { data: blobUrl, isLoading, isError } = useQuery({
    queryKey: [queryKey, meta.document_id, meta.content_hash],
    queryFn: async () => {
      const res = await previewRequestHandler(meta.endpoints.download);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      return URL.createObjectURL(blob);
    },
  });

  useEffect(() => {
    return () => {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [blobUrl]);

  if (imgFailed || isError) {
    return (
      <div className="flex min-h-[480px] flex-col items-center justify-center gap-4 px-4 text-center">
        <Warnings warnings={meta.warnings} />
        <p className="text-sm font-medium text-[var(--text-primary)]">{loadFailedTitle}</p>
        <p className="max-w-md text-sm text-[var(--text-muted)]">{loadFailedDescription}</p>
        <button
          type="button"
          disabled={downloading}
          className="rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 py-2 text-sm"
          onClick={onDownload}
        >
          {t("documents.docActions.downloadOriginal")}
        </button>
      </div>
    );
  }

  if (isLoading || !blobUrl) {
    return (
      <div className="min-h-[480px] animate-pulse rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/40" />
    );
  }

  return (
    <div className="flex min-h-[480px] flex-col">
      <Warnings warnings={meta.warnings} />
      <GlassPreviewToolbar
        filename={meta.filename}
        onDownload={onDownload}
        downloading={downloading}
        zoom={zoom}
      />
      <PreviewZoomViewport
        zoom={zoom}
        className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-elevated)]/50 p-4"
        contentClassName="flex justify-center p-0"
        minHeight={360}
      >
        <img
          src={blobUrl}
          alt={meta.filename}
          className="block h-auto max-w-full w-full object-contain object-top"
          draggable={false}
          onError={() => setImgFailed(true)}
        />
      </PreviewZoomViewport>
    </div>
  );
}
