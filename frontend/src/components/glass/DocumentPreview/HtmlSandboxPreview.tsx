// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** HTML 安全预览：JWT fetch → DOMPurify → sandbox iframe srcDoc，自适应全文高度。 */

import { useQuery } from "@tanstack/react-query";
import DOMPurify, { type Config } from "dompurify";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import GlassPreviewToolbar from "@/components/glass/DocumentPreview/GlassPreviewToolbar";
import PreviewZoomViewport from "@/components/glass/DocumentPreview/PreviewZoomViewport";
import { previewRequestHandler } from "@/components/glass/DocumentPreview/previewRequestHandler";
import type { PreviewMeta } from "@/components/glass/DocumentPreview/previewTypes";
import { usePreviewWarningLabel } from "@/hooks/useDomainLabels";
import { usePreviewZoom } from "@/components/glass/DocumentPreview/usePreviewZoom";

/** 消毒配置：保留文档结构与内联样式，放行 data:image 内嵌资源。 */
export const HTML_SANITIZE_CONFIG: Config = {
  WHOLE_DOCUMENT: true,
  RETURN_TRUSTED_TYPE: false,
  ADD_TAGS: ["style"],
  ADD_ATTR: ["target", "rel", "role", "aria-label", "aria-hidden"],
  ALLOWED_URI_REGEXP:
    /^(?:(?:https?|mailto|tel|data:image\/[a-z0-9+.-]+(?:;[a-z0-9=+,./-]*)?):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i,
  FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "base", "link"],
  FORBID_ATTR: [
    "onerror",
    "onload",
    "onclick",
    "onmouseover",
    "onfocus",
    "onblur",
    "onchange",
    "onsubmit",
  ],
};

const HTML_IFRAME_SANDBOX = "allow-same-origin";
const HTML_FRAME_MIN_HEIGHT = 480;

function wrapHtmlDocument(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "<!DOCTYPE html><html><head><meta charset=\"utf-8\"></head><body></body></html>";
  }
  if (/<!doctype/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) {
    return trimmed;
  }
  if (/<head[\s>]/i.test(trimmed) || /<body[\s>]/i.test(trimmed)) {
    return `<!DOCTYPE html><html>${trimmed}</html>`;
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${trimmed}</body></html>`;
}

function sanitizeHtmlDocument(raw: string): string {
  return DOMPurify.sanitize(wrapHtmlDocument(raw), HTML_SANITIZE_CONFIG);
}

interface HtmlSandboxPreviewProps {
  meta: PreviewMeta;
  onDownload: () => void;
  downloading: boolean;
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

export default function HtmlSandboxPreview({ meta, onDownload, downloading }: HtmlSandboxPreviewProps) {
  const { t } = useTranslation();
  const zoom = usePreviewZoom();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [frameHeight, setFrameHeight] = useState(HTML_FRAME_MIN_HEIGHT);

  const { data: sanitizedHtml, isLoading, isError, error } = useQuery({
    queryKey: ["html-sandbox", meta.document_id, meta.content_hash],
    queryFn: async () => {
      const res = await previewRequestHandler(meta.endpoints.download);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const raw = await res.text();
      return sanitizeHtmlDocument(raw);
    },
  });

  const syncFrameHeight = useCallback(() => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!doc) {
      return;
    }
    const body = doc.body;
    const root = doc.documentElement;
    const measured = Math.max(
      body?.scrollHeight ?? 0,
      body?.offsetHeight ?? 0,
      root?.scrollHeight ?? 0,
      root?.offsetHeight ?? 0,
    );
    setFrameHeight(Math.max(HTML_FRAME_MIN_HEIGHT, measured + 24));
  }, []);

  useEffect(() => {
    if (!sanitizedHtml) {
      return;
    }
    setFrameHeight(HTML_FRAME_MIN_HEIGHT);
  }, [sanitizedHtml]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || !sanitizedHtml) {
      return;
    }

    let resizeObserver: ResizeObserver | undefined;
    let disposed = false;

    const bindMediaListeners = (doc: Document) => {
      doc.querySelectorAll("img").forEach((img) => {
        if (!img.complete) {
          img.addEventListener("load", syncFrameHeight, { once: true });
          img.addEventListener("error", syncFrameHeight, { once: true });
        }
      });
    };

    const onReady = () => {
      if (disposed) {
        return;
      }
      syncFrameHeight();
      const doc = iframe.contentDocument;
      if (!doc) {
        return;
      }
      bindMediaListeners(doc);
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver?.disconnect();
        resizeObserver = new ResizeObserver(() => syncFrameHeight());
        resizeObserver.observe(doc.body ?? doc.documentElement);
      }
    };

    iframe.addEventListener("load", onReady);
    if (iframe.contentDocument?.readyState === "complete") {
      onReady();
    }

    return () => {
      disposed = true;
      iframe.removeEventListener("load", onReady);
      resizeObserver?.disconnect();
    };
  }, [sanitizedHtml, syncFrameHeight]);

  if (isLoading) {
    return (
      <div className="min-h-[480px] animate-pulse rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/40" />
    );
  }

  if (isError || sanitizedHtml == null) {
    const message = error instanceof Error ? error.message : t("preview.htmlLoadFailed");
    return (
      <div className="flex min-h-[480px] items-center justify-center rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-4 text-sm text-[var(--status-error)]">
        {t("preview.htmlLoadFailedPrefix")}
        {message}
      </div>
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
      <p className="mb-2 text-xs text-[var(--text-subtle)]">{t("preview.htmlSandboxHint")}</p>
      <PreviewZoomViewport
        zoom={zoom}
        minHeight={HTML_FRAME_MIN_HEIGHT}
        className="rebiu-html-preview-shell rounded-xl border border-[var(--glass-border)] bg-white"
        innerClassName="rebiu-html-preview-frame"
      >
        <iframe
          ref={iframeRef}
          title={t("preview.htmlTitle", { filename: meta.filename })}
          sandbox={HTML_IFRAME_SANDBOX}
          srcDoc={sanitizedHtml}
          className="block w-full border-0 bg-white"
          style={{ height: frameHeight, minHeight: HTML_FRAME_MIN_HEIGHT }}
        />
      </PreviewZoomViewport>
    </div>
  );
}

export { sanitizeHtmlDocument, wrapHtmlDocument };
