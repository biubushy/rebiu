// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Glass login: static background + lightweight form card. */

import { FormEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import GlassBackground from "@/components/glass/GlassBackground";
import GlassButton from "@/components/glass/GlassButton";
import LanguageToggle from "@/components/glass/LanguageToggle";
import ThemeToggle from "@/components/glass/ThemeToggle";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import { GlassPasswordInput } from "@/components/glass/GlassForm/GlassPasswordInput";
import { api, setToken } from "@/api/client";

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    api
      .get<{ enabled?: boolean }>("/admin/system/demo-mode")
      .then(({ data }) => {
        if (data?.enabled) {
          setUsername("demo");
          setPassword("demo123");
        }
      })
      .catch(() => {});
  }, []);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post("/admin/auth/login", { username, password });
      setToken(data.access_token);
      navigate("/");
    } catch {
      setError(t("auth.loginFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen">
      <GlassBackground />

      <div className="pointer-events-none absolute right-4 top-4 z-20 flex gap-2 sm:right-6 sm:top-6">
        <div className="pointer-events-auto flex gap-2">
          <LanguageToggle compact />
          <ThemeToggle compact />
        </div>
      </div>

      <div className="relative z-10 grid min-h-screen place-items-center px-4 py-10">
        <div className="w-full max-w-md space-y-6">
          <h1 className="text-center text-2xl font-semibold text-[var(--text-primary)]">
            {t("appAdminTitle")}
          </h1>

          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)]/90 backdrop-blur-sm">
            <form className="w-full space-y-5 p-8" onSubmit={onSubmit}>
              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-[var(--status-error)]/40 bg-[var(--status-error)]/10 px-3 py-2 text-sm text-[var(--status-error)]"
                >
                  {error}
                </p>
              ) : null}

              <div className="space-y-4">
                <GlassInput
                  label={t("form.username")}
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t("form.usernamePlaceholder")}
                  autoComplete="username"
                />
                <GlassPasswordInput
                  label={t("form.password")}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("form.passwordPlaceholder")}
                  autoComplete="current-password"
                />
              </div>

              <GlassButton type="submit" disabled={loading} className="w-full">
                {loading ? t("loggingIn") : t("auth.login")}
              </GlassButton>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
