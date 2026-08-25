// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 解析内容 Tab：只读文本区，可选中复制（无平移拖拽）。 */

import { useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import type { ParsedTabAvailability, ParsedTextOut } from "@/components/glass/DocumentPreview/previewTypes";
import { useToast } from "@/components/glass/GlassToast";
import { cn } from "@/lib/utils";

interface ParsedContentTabProps {
  endpoint: string;
  parsedTab: ParsedTabAvailability;
}

function ParsedSkeleton() {
  return (
    <div className="min-h-[480px] animate-pulse rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/40 p-6">
      <div className="mb-4 h-4 w-1/4 rounded bg-[var(--glass-border)]" />
      <div className="space-y-2">
        <div className="h-3 w-full rounded bg-[var(--glass-border)]/60" />
        <div className="h-3 w-11/12 rounded bg-[var(--glass-border)]/60" />
        <div className="h-3 w-4/5 rounded bg-[var(--glass-border)]/60" />
      </div>
    </div>
  );
}

export default function ParsedContentTab({ endpoint, parsedTab }: ParsedContentTabProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["parsed-text", endpoint],
    queryFn: async () => {
      const res = await api.get<ParsedTextOut>(endpoint);
      return res.data;
    },
    enabled: parsedTab === "available",
  });

  const onCopy = async () => {
    if (!data?.text) {
      return;
    }
    try {
      await navigator.clipboard.writeText(data.text);
      setCopied(true);
      toast.success(t("preview.copyParsedDone"));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("preview.copyFailed"));
    }
  };

  if (parsedTab === "empty") {
    return (
      <div className="flex min-h-[480px] flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm text-[var(--text-muted)]">{t("preview.noParsed")}</p>
        <p className="max-w-md text-xs text-[var(--text-subtle)]">{t("preview.parsed.emptyExtended")}</p>
      </div>
    );
  }

  if (isLoading) {
    return <ParsedSkeleton />;
  }

  if (isError || !data) {
    const message = error instanceof Error ? error.message : t("preview.loadParsedFailed");
    return (
      <div className="flex min-h-[480px] items-center justify-center rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-4 text-sm text-[var(--status-error)]">
        {t("preview.parsed.loadFailedPrefix")}
        {message}
      </div>
    );
  }

  const hasText = data.text.length > 0;
  const totalPart = data.truncated
    ? t("preview.charTotalPart", { total: data.total_chars.toLocaleString() })
    : "";

  return (
    <div className="flex min-h-[480px] flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/60 px-3 py-2">
        <p className="text-xs text-[var(--text-muted)]">
          {hasText
            ? t("preview.charSummary", {
                shown: data.returned_chars.toLocaleString(),
                totalPart,
              })
            : t("preview.emptyContent")}
        </p>
        <button
          type="button"
          disabled={!hasText}
          aria-label={t("preview.copyParsed")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors",
            hasText
              ? "text-[var(--text-muted)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
              : "cursor-not-allowed opacity-40",
          )}
          onClick={onCopy}
        >
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          {copied ? t("code.copied") : t("code.copy")}
        </button>
      </div>

      {data.truncated ? (
        <p className="mb-3 rounded-lg border border-[var(--status-warn)]/30 bg-[var(--status-warn)]/10 px-3 py-2 text-xs text-[var(--status-warn)]">
          {t("preview.parsed.truncatedHint", { max: data.max_chars.toLocaleString() })}
        </p>
      ) : null}

      <div className="rebiu-scrollbar min-h-[360px] max-h-[min(60vh,640px)] flex-1 overflow-auto rounded-xl border border-[var(--glass-border)] bg-[var(--bg-elevated)]/50">
        {hasText ? (
          <textarea
            readOnly
            value={data.text}
            aria-label={t("preview.parsedFullAria")}
            className="rebiu-scrollbar h-full min-h-[360px] w-full resize-none border-0 bg-transparent p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] outline-none select-text"
          />
        ) : (
          <div className="flex min-h-[360px] items-center justify-center text-sm text-[var(--text-muted)]">
            {t("preview.parsed.fulltextEmpty")}
          </div>
        )}
      </div>
    </div>
  );
}
