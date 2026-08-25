// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 领域状态/枚举的 i18n 标签（文档、知识库、组件健康等）。 */

import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function useDocumentStatusLabel() {
  const { t } = useTranslation();
  return useCallback(
    (status: string) => t(`documentStatus.${status}`, { defaultValue: status }),
    [t],
  );
}

export function useKbStatusLabel() {
  const { t } = useTranslation();
  return useCallback(
    (status: string) => {
      const key = `kbStatus.${status}`;
      const translated = t(key);
      return translated === key ? status : translated;
    },
    [t],
  );
}

export function useKbStatusPresentation() {
  const label = useKbStatusLabel();
  return useCallback(
    (status: string) => {
      const className =
        status === "ready"
          ? "text-[var(--status-ok)]"
          : status === "rebuilding"
            ? "text-[var(--status-warn)]"
            : status === "disabled"
              ? "text-[var(--text-subtle)]"
              : status === "empty"
                ? "text-[var(--text-muted)]"
                : "text-[var(--text-muted)]";
      return { text: label(status), className };
    },
    [label],
  );
}

export function useHealthStatusLabel() {
  const { t } = useTranslation();
  return useCallback(
    (status: string) => t(`healthStatus.${status}`, { defaultValue: status }),
    [t],
  );
}

export function usePreviewWarningLabel() {
  const { t } = useTranslation();
  return useCallback(
    (code: string) => t(`preview.warnings.${code}`, { defaultValue: code }),
    [t],
  );
}
