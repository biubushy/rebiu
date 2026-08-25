// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 有限条目集合的标准 Glass 卡片容器。 */

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface GlassCardProps {
  children: ReactNode;
  className?: string;
  /** 可点击卡片 */
  onClick?: () => void;
  /** 嵌套在其它可交互容器（如 dnd 手柄）内时用 div，避免 button 套 button */
  asDiv?: boolean;
}

export default function GlassCard({ children, className, onClick, asDiv }: GlassCardProps) {
  const Tag = onClick ? (asDiv ? "div" : "button") : "div";
  return (
    <Tag
      type={onClick && !asDiv ? "button" : undefined}
      role={onClick && asDiv ? "button" : undefined}
      tabIndex={onClick && asDiv ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick && asDiv
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        "rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/90 p-4 text-left backdrop-blur-sm transition-colors",
        onClick && "cursor-pointer hover:bg-[var(--glass-bg-hover)]",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
