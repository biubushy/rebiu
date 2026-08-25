// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 页面内容壳：统一垂直节奏与对齐基准。 */

import type { ReactNode } from "react";
import { LAYOUT } from "@/constants/layout";
import { cn } from "@/lib/utils";

export interface PageShellProps {
  children: ReactNode;
  className?: string;
  /** 子页（KB 文档/API Key）使用较紧间距 */
  compact?: boolean;
}

export default function PageShell({ children, className, compact }: PageShellProps) {
  return (
    <div className={cn(compact ? LAYOUT.compactStack : LAYOUT.pageStack, className)}>{children}</div>
  );
}
