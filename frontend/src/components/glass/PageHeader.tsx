// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 页面标题区：BlurText 动画 + 右侧操作区对齐。 */

import type { ReactNode } from "react";
import BlurText from "@/components/ui/BlurText";
import { LAYOUT } from "@/constants/layout";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  className?: string;
  /** 一级 Tab 页默认启用 BlurText */
  animated?: boolean;
  actions?: ReactNode;
}

export default function PageHeader({
  title,
  subtitle,
  className,
  animated = true,
  actions,
}: PageHeaderProps) {
  return (
    <header className={cn(className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className={cn("min-w-0", LAYOUT.headerSubtitleGap)}>
          {animated ? (
            <BlurText
              text={title}
              className="text-2xl font-semibold leading-tight text-[var(--text-primary)]"
              animateBy="words"
              delay={60}
            />
          ) : (
            <h1 className="text-2xl font-semibold leading-tight text-[var(--text-primary)]">{title}</h1>
          )}
          {subtitle ? <p className="text-sm leading-relaxed text-[var(--text-muted)]">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-3">{actions}</div> : null}
      </div>
    </header>
  );
}
