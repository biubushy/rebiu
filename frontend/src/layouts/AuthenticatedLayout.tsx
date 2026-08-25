// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 已登录页背景壳：GlassBackground + 内容 z-10。 */

import type { ReactNode } from "react";
import { Outlet } from "react-router-dom";
import GlassBackground from "@/components/glass/GlassBackground";

export interface AuthenticatedLayoutProps {
  /** 可选二级导航（SubPillNav） */
  subNav?: ReactNode;
  children?: ReactNode;
}

export default function AuthenticatedLayout({ subNav, children }: AuthenticatedLayoutProps) {
  return (
    <div className="relative min-h-screen">
      <GlassBackground />
      <div className="relative z-10 min-h-screen">
        {subNav}
        {children ?? <Outlet />}
      </div>
    </div>
  );
}
