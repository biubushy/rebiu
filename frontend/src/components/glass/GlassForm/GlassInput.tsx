// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 单行文本输入，替代 antd Input。 */

import { useId } from "react";
import { FieldShell, fieldControlClass, type GlassFieldProps } from "./fieldStyles";

export interface GlassInputProps
  extends GlassFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> {}

export function GlassInput({ label, error, hint, className, id, ...props }: GlassInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <FieldShell label={label} error={error} hint={hint} id={inputId}>
      <input id={inputId} className={fieldControlClass(error, className)} {...props} />
    </FieldShell>
  );
}
