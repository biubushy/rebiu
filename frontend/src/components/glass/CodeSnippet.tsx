// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 可复制代码块，用于 API 文档与集成示例。 */

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/glass/GlassToast";
import { cn } from "@/lib/utils";

export interface CodeSnippetProps {
  code: string;
  language?: string;
  className?: string;
}

export default function CodeSnippet({ code, language, className }: CodeSnippetProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(t("code.copied"));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("code.copyFailed"));
    }
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-[var(--glass-border)] bg-[var(--bg-elevated)]/80",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--glass-border)] px-3 py-1.5">
        <span className="text-xs text-[var(--text-subtle)]">{language ?? "code"}</span>
        <button
          type="button"
          aria-label={t("code.copyAria")}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
          onClick={onCopy}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? t("code.copied") : t("code.copy")}
        </button>
      </div>
      <pre className="max-h-[420px] overflow-auto p-3 text-xs leading-relaxed text-[var(--text-primary)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}
