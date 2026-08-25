// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 数字输入：自定义 Glass 微调按钮，替代原生 spin button。 */

import { ChevronDown, ChevronUp } from "lucide-react";
import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
  FieldShell,
  fieldControlClass,
  hideNativeNumberSpinners,
  interactiveCursor,
  type GlassFieldProps,
} from "./fieldStyles";

export interface GlassNumberInputProps
  extends GlassFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, "className" | "type"> {
  min?: number;
  max?: number;
}

function parseNumber(value: string | number | readonly string[] | undefined): number {
  const next = Number(value);
  return Number.isFinite(next) ? next : 0;
}

function resolveStep(step: string | number | undefined): number {
  if (step === undefined || step === "any") {
    return 1;
  }
  const next = Number(step);
  return Number.isFinite(next) && next > 0 ? next : 1;
}

export function GlassNumberInput({
  label,
  error,
  hint,
  className,
  id,
  min,
  max,
  step,
  value,
  disabled,
  onChange,
  ...props
}: GlassNumberInputProps) {
  const { t } = useTranslation();
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);
  const stepSize = resolveStep(step);

  const readValue = (): number => {
    if (value !== undefined && value !== "") {
      return parseNumber(value);
    }
    if (inputRef.current?.value !== "") {
      return parseNumber(inputRef.current?.value);
    }
    return min ?? 0;
  };

  const clamp = (next: number) => {
    let result = next;
    if (min !== undefined) {
      result = Math.max(min, result);
    }
    if (max !== undefined) {
      result = Math.min(max, result);
    }
    return result;
  };

  const emit = (next: number) => {
    const clamped = clamp(next);
    onChange?.({
      target: { value: String(clamped) },
    } as React.ChangeEvent<HTMLInputElement>);
  };

  const stepBy = (direction: 1 | -1) => {
    if (disabled) {
      return;
    }
    emit(readValue() + direction * stepSize);
  };

  const current = value !== undefined && value !== "" ? parseNumber(value) : undefined;
  const atMin = min !== undefined && current !== undefined && current <= min;
  const atMax = max !== undefined && current !== undefined && current >= max;

  return (
    <FieldShell label={label} error={error} hint={hint} id={inputId}>
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={onChange}
          className={cn(
            fieldControlClass(error, className),
            hideNativeNumberSpinners,
            "pr-10",
          )}
          {...props}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-1.5 right-1.5 flex w-7 flex-col overflow-hidden rounded-md border border-[var(--glass-border)] bg-[var(--bg-elevated)]"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label={t("formControls.increment")}
            disabled={disabled || atMax}
            className={cn(
              "pointer-events-auto flex flex-1 items-center justify-center text-[var(--text-muted)] transition-colors hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]",
              interactiveCursor,
            )}
            onClick={() => stepBy(1)}
          >
            <ChevronUp size={12} strokeWidth={2.5} />
          </button>
          <div className="h-px shrink-0 bg-[var(--glass-border)]" />
          <button
            type="button"
            tabIndex={-1}
            aria-label={t("formControls.decrement")}
            disabled={disabled || atMin}
            className={cn(
              "pointer-events-auto flex flex-1 items-center justify-center text-[var(--text-muted)] transition-colors hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]",
              interactiveCursor,
            )}
            onClick={() => stepBy(-1)}
          >
            <ChevronDown size={12} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </FieldShell>
  );
}
