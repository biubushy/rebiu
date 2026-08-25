// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 演示模式状态（来自 /admin/system/status）。 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { api } from "@/api/client";

interface SystemStatusResponse {
  demo_mode: { enabled: boolean };
}

interface DemoModeContextValue {
  enabled: boolean;
  loading: boolean;
  refresh: () => void;
}

const DemoModeContext = createContext<DemoModeContextValue | null>(null);

export function DemoModeProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["system-status"],
    queryFn: async () => {
      const { data: payload } = await api.get<SystemStatusResponse>("/admin/system/status");
      return payload;
    },
    staleTime: 30_000,
  });

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["system-status"] });
  }, [queryClient]);

  const value = useMemo(
    () => ({
      enabled: Boolean(data?.demo_mode?.enabled),
      loading: isLoading,
      refresh,
    }),
    [data?.demo_mode?.enabled, isLoading, refresh],
  );

  return <DemoModeContext.Provider value={value}>{children}</DemoModeContext.Provider>;
}

export function useDemoMode(): DemoModeContextValue {
  const ctx = useContext(DemoModeContext);
  if (!ctx) {
    throw new Error("useDemoMode must be used within DemoModeProvider");
  }
  return ctx;
}
