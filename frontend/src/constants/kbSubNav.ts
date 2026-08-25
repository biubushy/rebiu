// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Knowledge base detail SubPillNav entries. */

import type { TFunction } from "i18next";

export function kbSubNavItems(kbId: string, t: TFunction) {
  return [
    { label: t("kb.subNav.documents"), href: `/knowledge-bases/${kbId}/documents` },
    { label: t("kb.subNav.apiKeys"), href: `/knowledge-bases/${kbId}/api-keys` },
    { label: t("kb.subNav.apiGuide"), href: `/knowledge-bases/${kbId}/api-guide` },
  ];
}
