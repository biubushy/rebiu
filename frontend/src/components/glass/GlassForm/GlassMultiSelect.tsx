// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 多选胶囊：可切换 pill/chip，替代列表式多选。 */

import { X } from "lucide-react";
import { useId } from "react";
import GlassTooltip from "@/components/glass/GlassTooltip";
import { cn } from "@/lib/utils";
import { FieldShell, interactiveCursor, type GlassFieldProps } from "./fieldStyles";
import type { GlassSelectOption } from "./GlassSelect";

export interface GlassMultiSelectProps extends GlassFieldProps {
  options: GlassSelectOption[];
  value?: string[];
  onValueChange?: (values: string[]) => void;
  /** @deprecated 使用 onValueChange */
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
}

export function GlassMultiSelect({
  label,
  error,
  hint,
  className,
  id,
  options,
  value = [],
  onValueChange,
  onChange,
}: GlassMultiSelectProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const selected = new Set(value);

  const emit = (next: string[]) => {
    onValueChange?.(next);
    onChange?.({
      target: {
        selectedOptions: next.map((v) => ({ value: v })),
      },
    } as unknown as React.ChangeEvent<HTMLSelectElement>);
  };

  const toggle = (optionValue: string) => {
    const next = selected.has(optionValue)
      ? value.filter((v) => v !== optionValue)
      : [...value, optionValue];
    emit(next);
  };

  return (
    <FieldShell label={label} error={error} hint={hint} id={fieldId} className={className}>
      <div
        role="group"
        aria-labelledby={fieldId}
        className="min-h-11 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] px-3 py-2.5"
      >
        <div className="flex flex-wrap gap-2">
          {options.map((opt) => {
            const isOn = selected.has(opt.value);
            return (
              <GlassTooltip key={opt.value} content={opt.label} delayMs={280}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isOn}
                  className={cn(
                    interactiveCursor,
                    "inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    isOn
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-base)]"
                      : "border-[var(--glass-border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[var(--glass-inset)] hover:text-[var(--text-primary)]",
                  )}
                  onClick={() => toggle(opt.value)}
                >
                  <span className="truncate">{opt.label}</span>
                  {isOn ? <X size={12} strokeWidth={2.5} aria-hidden /> : null}
                </button>
              </GlassTooltip>
            );
          })}
        </div>
      </div>
    </FieldShell>
  );
}
