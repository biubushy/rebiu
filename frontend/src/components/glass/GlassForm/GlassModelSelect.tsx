// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 模型选择：内置 preset 下拉 + 可选自定义输入。 */

import { useTranslation } from "react-i18next";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import { GlassSelect, type GlassSelectOption } from "@/components/glass/GlassForm/GlassSelect";
import type { GlassFieldProps } from "@/components/glass/GlassForm/fieldStyles";

export const MODEL_SELECT_CUSTOM = "__custom__";

export interface GlassModelSelectProps extends GlassFieldProps {
  value: string;
  onChange: (value: string) => void;
  presets: GlassSelectOption[];
  required?: boolean;
  placeholder?: string;
}

export function GlassModelSelect({
  label,
  error,
  hint,
  className,
  id,
  value,
  onChange,
  presets,
  required,
  placeholder,
}: GlassModelSelectProps) {
  const { t } = useTranslation();

  if (presets.length === 0) {
    return (
      <GlassInput
        id={id}
        label={label}
        error={error}
        hint={hint}
        className={className}
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  const presetValues = new Set(presets.map((opt) => opt.value));
  const isCustom = value === "" || !presetValues.has(value);
  const selectValue = isCustom ? MODEL_SELECT_CUSTOM : value;

  return (
    <div className={className}>
      <GlassSelect
        id={id}
        label={label}
        error={error}
        hint={isCustom ? undefined : hint}
        required={required && !isCustom}
        options={[
          ...presets,
          { value: MODEL_SELECT_CUSTOM, label: t("settings.options.modelCustom") },
        ]}
        value={selectValue}
        onValueChange={(next) => {
          if (next === MODEL_SELECT_CUSTOM) {
            if (!isCustom) {
              onChange("");
            }
            return;
          }
          onChange(next);
        }}
      />
      {isCustom ? (
        <div className="mt-2">
          <GlassInput
            label={t("settings.fields.customModel")}
            required={required}
            value={value}
            placeholder={placeholder ?? t("settings.fields.customModelPlaceholder")}
            onChange={(e) => onChange(e.target.value)}
            hint={hint}
          />
        </div>
      ) : null}
    </div>
  );
}
