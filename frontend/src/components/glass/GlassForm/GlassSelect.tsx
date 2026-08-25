// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 单选下拉：Portal 面板，避免被相邻 card 层叠遮挡。 */

import { useTranslation } from "react-i18next";
import { Check, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GlassEllipsisText } from "@/components/glass/GlassTooltip";
import { cn } from "@/lib/utils";
import { FieldShell, fieldControlClass, glassScrollbar, interactiveCursor, type GlassFieldProps } from "./fieldStyles";

export interface GlassSelectOption {
  value: string;
  label: string;
}

export interface GlassSelectProps
  extends GlassFieldProps,
    Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "className" | "onChange"> {
  options: GlassSelectOption[];
  placeholder?: string;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
  onValueChange?: (value: string) => void;
}

interface MenuRect {
  top: number;
  left: number;
  width: number;
}

export function GlassSelect({
  label,
  error,
  hint,
  className,
  id,
  options,
  placeholder,
  value = "",
  disabled,
  required,
  onChange,
  onValueChange,
}: GlassSelectProps) {
  const { t } = useTranslation();
  const autoId = useId();
  const selectId = id ?? autoId;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [menuRect, setMenuRect] = useState<MenuRect | null>(null);

  const selectedOption = options.find((opt) => opt.value === value);
  const displayLabel = selectedOption?.label ?? placeholder ?? t("form.selectPlaceholder");

  const syncMenuRect = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }
    const rect = trigger.getBoundingClientRect();
    setMenuRect({
      top: rect.bottom + 4,
      left: rect.left,
      width: rect.width,
    });
  }, []);

  useEffect(() => {
    if (!open) {
      setMenuRect(null);
      return;
    }
    syncMenuRect();
    const onScrollOrResize = () => syncMenuRect();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, syncMenuRect]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onDocClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const pick = (next: string) => {
    onValueChange?.(next);
    onChange?.({ target: { value: next } } as React.ChangeEvent<HTMLSelectElement>);
    setOpen(false);
  };

  const menu =
    open && menuRect
      ? createPortal(
          <ul
            ref={menuRef}
            role="listbox"
            aria-labelledby={selectId}
            style={{
              position: "fixed",
              top: menuRect.top,
              left: menuRect.left,
              width: menuRect.width,
            }}
            className={cn(
              "z-[9990] max-h-56 overflow-y-auto rounded-xl border border-[var(--glass-border)] bg-[var(--bg-elevated)] py-1 shadow-lg backdrop-blur-md",
              glassScrollbar,
            )}
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li key={opt.value} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={cn(
                      interactiveCursor,
                      "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors",
                      isSelected
                        ? "bg-[var(--glass-bg-hover)] text-[var(--text-primary)]"
                        : "text-[var(--text-muted)] hover:bg-[var(--glass-bg)] hover:text-[var(--text-primary)]",
                    )}
                    onClick={() => pick(opt.value)}
                  >
                    <GlassEllipsisText text={opt.label} as="span" />
                    {isSelected ? <Check size={14} aria-hidden /> : null}
                  </button>
                </li>
              );
            })}
          </ul>,
          document.body,
        )
      : null;

  return (
    <FieldShell label={label} error={error} hint={hint} id={selectId} className={className}>
      <div ref={rootRef} className="relative">
        <button
          ref={triggerRef}
          type="button"
          id={selectId}
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            fieldControlClass(error),
            interactiveCursor,
            "flex items-center justify-between gap-2 text-left",
            !selectedOption && placeholder && "text-[var(--text-subtle)]",
            disabled && "opacity-50",
          )}
          onClick={() => {
            if (!disabled) {
              setOpen((prev) => !prev);
            }
          }}
        >
          <GlassEllipsisText
            text={displayLabel || placeholder || ""}
            as="span"
            className={!selectedOption && placeholder ? "text-[var(--text-subtle)]" : undefined}
          />
          <ChevronDown
            size={16}
            aria-hidden
            className={cn(
              "shrink-0 text-[var(--text-muted)] transition-transform",
              open && "rotate-180",
            )}
          />
        </button>

        {menu}

        {required ? (
          <input
            tabIndex={-1}
            aria-hidden
            className="pointer-events-none absolute opacity-0"
            value={value}
            required
            onChange={() => undefined}
          />
        ) : null}
      </div>
    </FieldShell>
  );
}
