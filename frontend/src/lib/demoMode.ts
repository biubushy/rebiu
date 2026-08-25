// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 演示模式 API 错误识别。 */

import type { AxiosError } from "axios";

export function isDemoModeBlockedError(error: unknown): boolean {
  const axiosError = error as AxiosError<{ error?: { code?: string; message?: string } }>;
  return axiosError.response?.data?.error?.code === "DEMO_MODE_BLOCKED";
}

export function demoModeBlockedMessage(error: unknown): string | undefined {
  const axiosError = error as AxiosError<{ error?: { message?: string } }>;
  return axiosError.response?.data?.error?.message;
}
