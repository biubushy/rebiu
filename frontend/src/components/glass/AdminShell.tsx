// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Admin shell: fixed PillNav header + content Outlet. */

import { LogOut, UserCog } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import PillNav, { type PillNavItem } from "@/components/ui/PillNav";
import { clearToken } from "@/api/client";
import GlassConfirmDialog from "@/components/glass/GlassConfirmDialog";
import ChangeAccountModal from "@/components/glass/ChangeAccountModal";
import DemoModeBanner from "@/components/glass/DemoModeBanner";
import LanguageToggle from "@/components/glass/LanguageToggle";
import ThemeToggle from "@/components/glass/ThemeToggle";
import BrandMark from "@/components/brand/BrandMark";
import { useDemoMode } from "@/contexts/DemoModeContext";
import { useTheme } from "@/contexts/ThemeProvider";
import { LAYOUT } from "@/constants/layout";
import { pillNavThemeFor } from "@/lib/theme";
import { cn } from "@/lib/utils";

function resolveActiveHref(pathname: string): string {
  if (pathname.startsWith("/knowledge-bases")) return "/knowledge-bases";
  if (pathname.startsWith("/mcp-gateway")) return "/mcp-gateway";
  if (pathname.startsWith("/settings")) return "/settings";
  return "/";
}

export default function AdminShell() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { enabled: demoMode } = useDemoMode();
  const activeHref = resolveActiveHref(location.pathname);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [changeAccountOpen, setChangeAccountOpen] = useState(false);
  const pillNavTheme = pillNavThemeFor(theme);

  const navItems: PillNavItem[] = useMemo(
    () => [
      { label: t("nav.dashboard"), href: "/", ariaLabel: t("nav.dashboard") },
      { label: t("nav.knowledgeBases"), href: "/knowledge-bases", ariaLabel: t("nav.knowledgeBases") },
      { label: t("nav.mcpGateway"), href: "/mcp-gateway", ariaLabel: t("nav.mcpGateway") },
      { label: t("nav.settings"), href: "/settings", ariaLabel: t("nav.settings") },
    ],
    [t],
  );

  const handleLogout = () => {
    clearToken();
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-[var(--glass-border)]/40 bg-[var(--bg-base)]/85 px-4 py-3 backdrop-blur-md md:px-6">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1 md:flex md:justify-center">
            <PillNav
              embedded
              className="w-full"
              logo={<BrandMark size={26} adaptive={false} />}
              logoAlt={t("brandMenuAlt")}
              items={navItems}
              activeHref={activeHref}
              initialLoadAnimation={false}
              logoMenuItems={[
                {
                  label: t("auth.changeAccount"),
                  icon: <UserCog size={16} />,
                  onClick: () => setChangeAccountOpen(true),
                },
                {
                  label: t("actions.logout"),
                  icon: <LogOut size={16} />,
                  variant: "danger",
                  onClick: () => setLogoutOpen(true),
                },
              ]}
              {...pillNavTheme}
            />
          </div>
          <LanguageToggle compact className="shrink-0" />
          <ThemeToggle compact className="shrink-0" />
        </div>
      </header>
      <DemoModeBanner />
      <ChangeAccountModal open={changeAccountOpen} onClose={() => setChangeAccountOpen(false)} />
      <GlassConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          handleLogout();
        }}
        title={t("auth.logoutTitle")}
        description={t("auth.logoutDescription")}
        confirmLabel={t("actions.logout")}
      />
      <main
        className={cn("flex-1 px-6 pb-10 lg:px-10", demoMode ? "pt-4" : LAYOUT.headerOffset)}
      >
        <div className={LAYOUT.content}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
