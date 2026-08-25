// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** POST /query filter option labels (i18n). */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  kbDocumentMimeCategoryOptions,
  kbDocumentStatusOptions,
} from "@/lib/kbDocumentQueryParams";

export function useKbQueryFilterOptions() {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      statusOptions: kbDocumentStatusOptions(t),
      mimeOptions: kbDocumentMimeCategoryOptions(t),
    }),
    [t],
  );
}
