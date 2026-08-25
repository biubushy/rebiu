// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Axios 客户端：JWT 拦截与 401 跳转登录。 */

import axios from "axios";
import { isDemoModeBlockedError, demoModeBlockedMessage } from "@/lib/demoMode";

const TOKEN_KEY = "rebiu_token";

/** 401 表示「当前密码错误」而非 JWT 失效，不应清除 token 或跳转登录。 */
const PASSWORD_CONFIRM_401_PATHS = [
  "/admin/system/demo-mode",
  "/admin/auth/account",
] as const;

function shouldRedirectLoginOn401(url: string | undefined): boolean {
  if (!url || url.includes("/admin/auth/login")) {
    return false;
  }
  return !PASSWORD_CONFIRM_401_PATHS.some((path) => url.includes(path));
}

export const api = axios.create({
  baseURL: "",
  timeout: 120_000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (isDemoModeBlockedError(error)) {
      const message = demoModeBlockedMessage(error) ?? "Demo mode blocked";
      error.demoModeBlocked = true;
      error.message = message;
    }
    if (error.response?.status === 401 && shouldRedirectLoginOn401(error.config?.url)) {
      localStorage.removeItem(TOKEN_KEY);
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}
