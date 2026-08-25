// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 轻量 Glass 按钮：无 WebGL，用于业务页 CTA（性能优先）。 */

import { cn } from "@/lib/utils";
import { interactiveCursor } from "@/components/glass/GlassForm/fieldStyles";

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost";
}

export default function GlassButton({
  className,
  variant = "primary",
  children,
  type = "button",
  ...props
}: GlassButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        interactiveCursor,
        "inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition-colors",
        "disabled:opacity-50",
        variant === "primary" &&
          "border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]",
        variant === "ghost" && "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
