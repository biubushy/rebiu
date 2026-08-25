// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Theme toggle: SpecularButton + icon rotation (GSAP). */

import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import SpecularButton from "@/components/ui/SpecularButton";
import { useTheme } from "@/contexts/ThemeProvider";
import { specularButtonThemeFor } from "@/lib/theme";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps {
  className?: string;
  compact?: boolean;
}

export default function ThemeToggle({ className, compact = false }: ThemeToggleProps) {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";
  const specular = specularButtonThemeFor(theme);
  const label = isLight ? t("theme.switchToDark") : t("theme.switchToLight");
  const title = isLight ? t("theme.dark") : t("theme.light");

  return (
    <div className={cn("inline-flex", className)} title={title}>
      <span className="sr-only">{label}</span>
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
        onClick={toggleTheme}
        className={cn(compact ? "!px-2.5 !py-2" : "!px-3 !py-2.5", "shrink-0")}
        aria-label={label}
      >
        {isLight ? <Moon size={compact ? 18 : 20} /> : <Sun size={compact ? 18 : 20} />}
      </SpecularButton>
    </div>
  );
}
