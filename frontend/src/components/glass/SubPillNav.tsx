// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 二级导航：轻量 Link 条，替代 PillNav 避免 GSAP 圈层重叠（KB 子路由）。 */

import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export interface SubPillNavItem {
  label: string;
  href: string;
}

export interface SubPillNavProps {
  items: SubPillNavItem[];
  activeHref: string;
  backHref?: string;
  className?: string;
}

export default function SubPillNav({
  items,
  activeHref,
  backHref = "/knowledge-bases",
  className,
}: SubPillNavProps) {
  const { t } = useTranslation();

  return (
    <nav
      aria-label={t("kb.subNav.aria")}
      className={cn(
        "flex flex-wrap items-center gap-2 border-b border-[var(--glass-border)]/50 pb-3",
        className,
      )}
    >
      <Link
        to={backHref}
        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={14} aria-hidden />
        {t("nav.back")}
      </Link>
      <span className="h-4 w-px shrink-0 bg-[var(--glass-border)]" aria-hidden />
      {items.map((item) => {
        const active = activeHref === item.href;
        return (
          <Link
            key={item.href}
            to={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm transition-colors",
              active
                ? "bg-[var(--text-primary)] text-[var(--bg-base)]"
                : "text-[var(--text-muted)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-primary)]",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
