// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 浏览网格图形区左上角批量选中框。 */

import { cn } from "@/lib/utils";

export interface KbBrowseSelectCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  label: string;
}

export default function KbBrowseSelectCheckbox({
  checked,
  onToggle,
  label,
}: KbBrowseSelectCheckboxProps) {
  return (
    <label
      className={cn(
        "inline-flex cursor-pointer rounded-md p-1",
        "hover:bg-black/20 focus-within:ring-2 focus-within:ring-[var(--status-ok)]",
      )}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <input
        type="checkbox"
        checked={checked}
        aria-label={label}
        className="size-4 rounded border-[var(--glass-border)] accent-[var(--status-ok)]"
        onChange={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        onClick={(e) => e.stopPropagation()}
      />
    </label>
  );
}
