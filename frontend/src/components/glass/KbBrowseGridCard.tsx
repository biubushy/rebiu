// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 浏览网格项统一卡片壳：与文件夹卡同布局（边框、图形区、底栏标题）。 */

import type { ReactNode } from "react";
import { GlassEllipsisText } from "@/components/glass/GlassTooltip";
import KbBrowseSelectCheckbox from "@/components/glass/KbBrowseSelectCheckbox";
import { cn } from "@/lib/utils";

export interface KbBrowseGridCardSelection {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
}

export interface KbBrowseGridCardProps {
  onClick: () => void;
  graphic: ReactNode;
  title: string;
  /** 悬停 title 与无障碍说明 */
  titleTooltip?: string;
  subtitle?: ReactNode;
  topRight?: ReactNode;
  selection?: KbBrowseGridCardSelection;
  highlighted?: boolean;
  dropActive?: boolean;
  className?: string;
  /** 文件卡拖拽时外层已有点击，可设为 false 避免嵌套交互冲突 */
  interactive?: boolean;
  dataDocId?: string;
}

function GraphicArea({
  graphic,
  selection,
}: {
  graphic: ReactNode;
  selection?: KbBrowseGridCardSelection;
}) {
  return (
    <div className="relative flex max-h-[88px] w-full items-end justify-center overflow-visible">
      <div className="relative shrink-0">
        {selection ? (
          <div className="absolute left-0 top-0 z-10 -translate-x-1 -translate-y-0.5 pointer-events-auto">
            <KbBrowseSelectCheckbox
              checked={selection.checked}
              onToggle={selection.onToggle}
              label={selection.ariaLabel}
            />
          </div>
        ) : null}
        <div className="pointer-events-none flex max-h-[88px] select-none items-end justify-center overflow-hidden">
          {graphic}
        </div>
      </div>
    </div>
  );
}

export default function KbBrowseGridCard({
  onClick,
  graphic,
  title,
  titleTooltip,
  subtitle,
  topRight,
  selection,
  highlighted,
  dropActive,
  className,
  interactive = true,
  dataDocId,
}: KbBrowseGridCardProps) {
  const tooltip = titleTooltip ?? title;
  const batchSelected = selection?.checked ?? false;

  return (
    <div
      data-doc-id={dataDocId}
      className={cn(
        "relative flex min-h-[140px] min-w-0 flex-col items-center overflow-visible rounded-2xl border p-3 text-center transition-colors",
        dropActive
          ? "border-[var(--status-ok)] bg-[var(--glass-bg-hover)]"
          : batchSelected
            ? "border-[var(--status-ok)]/70 bg-[var(--glass-bg)]/90 ring-1 ring-inset ring-[var(--status-ok)]/35"
            : highlighted
              ? "border-[var(--status-ok)] bg-[var(--glass-bg)]/80 ring-1 ring-inset ring-[var(--status-ok)]/40"
              : "border-transparent hover:border-[var(--glass-border)] hover:bg-[var(--glass-bg)]/80",
        className,
      )}
    >
      {topRight ? (
        <div className="absolute right-1 top-1 z-20">
          <div className="relative">{topRight}</div>
        </div>
      ) : null}
      {interactive ? (
        <button
          type="button"
          className="group flex w-full min-w-0 flex-col items-center gap-2"
          onClick={onClick}
        >
          <GraphicArea graphic={graphic} selection={selection} />
          <div className="w-full min-w-0 px-1">
            <GlassEllipsisText
              text={tooltip}
              as="span"
              className="block text-sm font-medium text-[var(--text-primary)] group-hover:underline"
            />
            {subtitle ? (
              <div className="mt-0.5 text-xs tabular-nums text-[var(--text-muted)]">{subtitle}</div>
            ) : null}
          </div>
        </button>
      ) : (
        <div className="flex w-full min-w-0 flex-col items-center gap-2">
          <GraphicArea graphic={graphic} selection={selection} />
          <div className="w-full min-w-0 px-1">
            <GlassEllipsisText
              text={tooltip}
              as="span"
              className="block text-sm font-medium text-[var(--text-primary)]"
            />
            {subtitle ? (
              <div className="mt-0.5 text-xs tabular-nums text-[var(--text-muted)]">{subtitle}</div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
