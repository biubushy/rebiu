// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 密码输入，替代 antd Input.Password。 */

import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { FieldShell, fieldControlClass, interactiveCursor, type GlassFieldProps } from "./fieldStyles";

export interface GlassPasswordInputProps
  extends GlassFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, "className" | "type"> {}

export function GlassPasswordInput({
  label,
  error,
  hint,
  className,
  id,
  ...props
}: GlassPasswordInputProps) {
  const { t } = useTranslation();
  const autoId = useId();
  const inputId = id ?? autoId;
  const [visible, setVisible] = useState(false);

  return (
    <FieldShell label={label} error={error} hint={hint} id={inputId}>
      <div className="relative">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          className={cn(fieldControlClass(error, className), "pr-10")}
          {...props}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={visible ? t("formControls.hidePassword") : t("formControls.showPassword")}
          className={cn(
            interactiveCursor,
            "absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]",
          )}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </FieldShell>
  );
}
