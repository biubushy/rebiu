// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** GlassForm 共享样式令牌。 */

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface GlassFieldProps {
  label?: string;
  error?: string;
  hint?: string;
  className?: string;
  id?: string;
}

/** Glass 主题滚动条（可叠加到 overflow 容器） */
export const glassScrollbar =
  "[scrollbar-width:thin] [scrollbar-color:var(--glass-border)_transparent] [&::-webkit-scrollbar]:size-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--glass-border)] hover:[&::-webkit-scrollbar-thumb]:bg-[var(--glass-inset)]";

/** 可点击控件统一手型（disabled 时为 not-allowed） */
export const interactiveCursor = "cursor-pointer disabled:cursor-not-allowed";

/** 隐藏原生 number 输入框微调箭头 */
export const hideNativeNumberSpinners =
  "[appearance:textfield] [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

export function fieldControlClass(error?: string, className?: string) {
  return cn(
    "w-full rounded-xl border bg-[var(--glass-bg)] px-3 py-2 text-sm text-[var(--text-primary)]",
    "border-[var(--glass-border)] placeholder:text-[var(--text-subtle)]",
    "focus:border-[var(--glass-inset)] focus:outline-none focus:ring-1 focus:ring-[var(--glass-inset)]",
    error && "border-[var(--status-error)] focus:ring-[var(--status-error)]",
    className,
  );
}

export function FieldShell({
  label,
  error,
  hint,
  id,
  className,
  children,
}: GlassFieldProps & { children: ReactNode }) {
  return (
    <div className={cn("block space-y-1.5 text-sm", className)}>
      {label ? (
        <label htmlFor={id} className="text-[var(--text-muted)]">
          {label}
        </label>
      ) : null}
      {children}
      {error ? <span className="text-xs text-[var(--status-error)]">{error}</span> : null}
      {!error && hint ? <span className="text-xs text-[var(--text-subtle)]">{hint}</span> : null}
    </div>
  );
}
