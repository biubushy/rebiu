// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

import { useTranslation } from "react-i18next";
import { useDemoMode } from "@/contexts/DemoModeContext";

export default function DemoModeBanner() {
  const { t } = useTranslation();
  const { enabled } = useDemoMode();

  if (!enabled) {
    return null;
  }

  return (
    <div
      role="status"
      className="mt-[4.75rem] border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-700 dark:text-amber-200"
    >
      {t("demoMode.banner")}
    </div>
  );
}
