// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 开关：label 与 track 同一行、纵向居中对齐。 */

import { useId } from "react";
import { cn } from "@/lib/utils";
import { interactiveCursor } from "./fieldStyles";

export interface GlassSwitchProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "className" | "type"> {
  label?: string;
  error?: string;
  className?: string;
  id?: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

export function GlassSwitch({
  label,
  error,
  className,
  id,
  checked = false,
  disabled,
  onCheckedChange,
  onChange,
  ...props
}: GlassSwitchProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  const setChecked = (next: boolean) => {
    onCheckedChange?.(next);
    onChange?.({
      target: { checked: next },
    } as React.ChangeEvent<HTMLInputElement>);
  };

  return (
    <div className={cn("text-sm", className)}>
      <div className="inline-flex items-center gap-3">
        {label ? (
          <label htmlFor={inputId} className="leading-none text-[var(--text-muted)]">
            {label}
          </label>
        ) : null}
        <button
          type="button"
          role="switch"
          id={inputId}
          aria-checked={checked}
          disabled={disabled}
          className={cn(
            interactiveCursor,
            "relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--glass-inset)]",
            "disabled:opacity-50",
            checked
              ? "border-[var(--status-ok)] bg-[var(--status-ok)]"
              : "border-[var(--glass-border)] bg-[var(--bg-elevated)]",
          )}
          onClick={() => setChecked(!checked)}
        >
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-1/2 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform -translate-y-1/2",
              checked ? "translate-x-5" : "translate-x-0",
            )}
          />
        </button>
      </div>
      {error ? <span className="mt-1 block text-xs text-[var(--status-error)]">{error}</span> : null}
      <input
        type="checkbox"
        className="sr-only"
        tabIndex={-1}
        checked={checked}
        disabled={disabled}
        onChange={(e) => setChecked(e.target.checked)}
        {...props}
      />
    </div>
  );
}
