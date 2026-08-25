// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 界面语言切换（中 / En），与 ThemeToggle 并列于顶栏。 */

import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import SpecularButton from "@/components/ui/SpecularButton";
import { useTheme } from "@/contexts/ThemeProvider";
import { type AppLanguage, normalizeAppLanguage } from "@/i18n/storage";
import { specularButtonThemeFor } from "@/lib/theme";
import { cn } from "@/lib/utils";

export interface LanguageToggleProps {
  className?: string;
  compact?: boolean;
}

export default function LanguageToggle({ className, compact = false }: LanguageToggleProps) {
  const { i18n, t } = useTranslation();
  const { theme } = useTheme();
  const specular = specularButtonThemeFor(theme);
  const lang = normalizeAppLanguage(i18n.language);
  const next: AppLanguage = lang === "zh" ? "en" : "zh";

  const switchLabel = t("language.switchTo", { lang: t(`language.name.${next}`) });
  const currentLabel = t(`language.name.${lang}`);

  return (
    <div className={cn("inline-flex", className)} title={currentLabel}>
      <span className="sr-only">{switchLabel}</span>
      <SpecularButton
        type="button"
        radius={compact ? 12 : 14}
        thickness={1.2}
        speed={0.35}
        followMouse
        autoAnimate={false}
        textColor={specular.textColor}
        baseColor={specular.baseColor}
        lineColor={specular.lineColor}
        onClick={() => void i18n.changeLanguage(next)}
        className={cn(
          compact ? "!px-2.5 !py-2 !text-[0.75rem] !font-medium" : "!px-3 !py-2.5 !text-sm",
          "shrink-0 tabular-nums",
        )}
        aria-label={switchLabel}
      >
        <span className="inline-flex items-center gap-1.5">
          <Languages size={compact ? 16 : 18} strokeWidth={2} aria-hidden />
          {lang === "zh" ? t("language.short.zh") : t("language.short.en")}
        </span>
      </SpecularButton>
    </div>
  );
}
