// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 知识库列表空态：FadeContent + 创建引导。 */

import FadeContent from "@/components/ui/FadeContent";
import GlassButton from "@/components/glass/GlassButton";
import { Database } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface KbEmptyStateProps {
  onCreate: () => void;
}

export default function KbEmptyState({ onCreate }: KbEmptyStateProps) {
  const { t } = useTranslation();
  return (
    <FadeContent threshold={0.2} duration={800} className="py-16">
      <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-8 py-12 text-center backdrop-blur-xl">
        <Database className="mb-4 text-[var(--text-muted)]" size={40} strokeWidth={1.25} />
        <h2 className="text-lg font-medium text-[var(--text-primary)]">{t("kb.list.emptyTitle")}</h2>
        <p className="mt-2 text-sm text-[var(--text-muted)]">{t("kb.list.emptyDescription")}</p>
        <GlassButton type="button" className="mt-6" onClick={onCreate}>
          {t("kb.list.emptyCta")}
        </GlassButton>
      </div>
    </FadeContent>
  );
}
