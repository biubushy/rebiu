// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 调用指南共用 UI 片段。 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import GlassCard from "@/components/glass/GlassCard";
import { cn } from "@/lib/utils";
import { guideTabLabels } from "./guideLocale";
import type { GuideTabId } from "./guideConstants";

export function GuideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <GlassCard className="space-y-3 p-5">
      <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
      {children}
    </GlassCard>
  );
}

export function FieldTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: readonly (readonly string[])[];
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--glass-border)]">
      <table className="w-full min-w-[520px] text-left text-xs">
        <thead className="bg-[var(--glass-bg-hover)]/60 text-[var(--text-muted)]">
          <tr>
            {columns.map((col) => (
              <th key={col} className="px-3 py-2 font-medium">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--glass-border)]">
          {rows.map((row) => (
            <tr key={row.join("|")} className="text-[var(--text-primary)]">
              {row.map((cell, index) => (
                <td
                  key={`${row[0]}-${index}`}
                  className={index === 0 ? "px-3 py-2 font-mono text-[var(--status-ok)]" : "px-3 py-2"}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GuideTabNav({
  activeTab,
  onTabChange,
}: {
  activeTab: GuideTabId;
  onTabChange: (id: GuideTabId) => void;
}) {
  const { t } = useTranslation();
  const tabs = guideTabLabels(t);

  return (
    <nav
      className={cn(
        "flex gap-2 overflow-x-auto rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/40 p-2",
        "[scrollbar-width:thin] [scrollbar-color:var(--glass-border)_transparent]",
      )}
      aria-label={t("apiGuide.navAria")}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={cn(
            "shrink-0 rounded-lg px-3 py-1.5 text-sm transition-colors",
            activeTab === tab.id
              ? "bg-[var(--text-primary)] text-[var(--bg-base)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
          )}
          aria-current={activeTab === tab.id ? "page" : undefined}
          onClick={() => onTabChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}

export function MutedP({ children }: { children: ReactNode }) {
  return <p className="text-sm leading-relaxed text-[var(--text-muted)]">{children}</p>;
}

export function SubtleP({ children }: { children: ReactNode }) {
  return <p className="text-xs leading-relaxed text-[var(--text-subtle)]">{children}</p>;
}
