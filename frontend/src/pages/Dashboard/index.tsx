// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 系统状态大盘：统计卡片 + 组件健康卡片网格。 */

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import GlassCard from "@/components/glass/GlassCard";
import PageHeader from "@/components/glass/PageHeader";
import PageShell from "@/components/glass/PageShell";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { LAYOUT } from "@/constants/layout";
import { useHealthStatusLabel } from "@/hooks/useDomainLabels";
import { useTheme } from "@/contexts/ThemeProvider";
import { cn } from "@/lib/utils";

interface SystemStatus {
  api: { status: string; detail?: string };
  redis: { status: string; detail?: string };
  qdrant: { status: string; detail?: string };
  worker: { status: string; last_heartbeat?: string };
  mineru: { status: string; queued_tasks: number };
  embedding: { status: string; detail?: string };
  rerank: { status: string; detail?: string };
  index_queue: {
    queued: number;
    running: number;
    failed_24h: number;
    kb_rebuild_active?: number;
  };
  knowledge_bases: {
    total: number;
    ready: number;
    rebuilding: number;
    empty: number;
    disabled: number;
  };
}

function statusClass(value: string) {
  if (value === "healthy" || value === "configured") {
    return "text-[var(--status-ok)]";
  }
  if (value === "unconfigured" || value === "missing") {
    return "text-[var(--status-warn)]";
  }
  return "text-[var(--status-error)]";
}

function formatHeartbeat(iso?: string) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const healthLabel = useHealthStatusLabel();
  const { theme } = useTheme();
  const spotlightTint =
    theme === "light" ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.22)";

  const statCards = [
    {
      key: "queued",
      label: t("dashboard.stats.queued"),
      hint: t("dashboard.stats.queuedHint"),
      pick: (d: SystemStatus) => d.index_queue.queued,
    },
    {
      key: "running",
      label: t("dashboard.stats.running"),
      hint: t("dashboard.stats.runningHint"),
      pick: (d: SystemStatus) => d.index_queue.running,
    },
    {
      key: "failed",
      label: t("dashboard.stats.failed24h"),
      hint: t("dashboard.stats.failed24hHint"),
      pick: (d: SystemStatus) => d.index_queue.failed_24h,
    },
    {
      key: "kbRebuild",
      label: t("dashboard.stats.kbRebuildActive"),
      hint: t("dashboard.stats.kbRebuildActiveHint"),
      pick: (d: SystemStatus) => d.index_queue.kb_rebuild_active ?? 0,
    },
    {
      key: "rebuilding",
      label: t("dashboard.stats.rebuildingKb"),
      hint: t("dashboard.stats.rebuildingKbHint"),
      pick: (d: SystemStatus) => d.knowledge_bases.rebuilding,
    },
  ] as const;

  const { data, isLoading, dataUpdatedAt } = useQuery({
    queryKey: ["system-status"],
    queryFn: async () => (await api.get<SystemStatus>("/admin/system/status")).data,
    refetchInterval: 10_000,
  });

  const components = data
    ? [
        { name: "API", status: data.api.status, detail: data.api.detail },
        { name: "Redis", status: data.redis.status, detail: data.redis.detail },
        { name: "Qdrant", status: data.qdrant.status, detail: data.qdrant.detail },
        {
          name: "Worker",
          status: data.worker.status,
          detail: formatHeartbeat(data.worker.last_heartbeat) ?? undefined,
        },
        {
          name: "MinerU",
          status: data.mineru.status,
          detail:
            data.mineru.queued_tasks > 0
              ? t("dashboard.mineruQueuedTasks", { count: data.mineru.queued_tasks })
              : undefined,
        },
        { name: "Embedding", status: data.embedding.status, detail: data.embedding.detail },
        { name: "Rerank", status: data.rerank.status, detail: data.rerank.detail },
      ]
    : [];

  const kbStats = data
    ? [
        { label: t("dashboard.kbStats.total"), value: data.knowledge_bases.total },
        { label: t("dashboard.kbStats.ready"), value: data.knowledge_bases.ready },
        { label: t("dashboard.kbStats.rebuilding"), value: data.knowledge_bases.rebuilding },
        { label: t("dashboard.kbStats.empty"), value: data.knowledge_bases.empty },
        { label: t("dashboard.kbStats.disabled"), value: data.knowledge_bases.disabled },
      ]
    : [];

  if (isLoading && !data) {
    return (
      <PageShell>
        <PageHeader title={t("dashboard.title")} subtitle={t("dashboard.subtitle")} />
        <p className="text-sm text-[var(--text-muted)]">{t("loading")}</p>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        title={t("dashboard.title")}
        subtitle={
          dataUpdatedAt ? t("dashboard.subtitleWithRefresh") : t("dashboard.subtitle")
        }
      />

      <section className="mt-0">
        <h2 className="text-base font-medium text-[var(--text-primary)]">
          {t("dashboard.indexProgressTitle")}
        </h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">{t("dashboard.indexProgressHint")}</p>
        <div className={cn(LAYOUT.statGrid, "mt-4")}>
          {statCards.map((stat) => {
            const value = data ? stat.pick(data) : 0;
            return (
              <GlassCard key={stat.key} className="p-5">
                <p className="text-xs text-[var(--text-muted)]" title={stat.hint}>
                  {stat.label}
                </p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {value}
                </p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-4 text-base font-medium text-[var(--text-primary)]">
          {t("dashboard.componentsTitle")}
        </h2>
        {components.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">{t("dashboard.noComponentData")}</p>
        ) : (
          <div className={LAYOUT.cardGrid}>
            {components.map((component) => (
              <SpotlightCard key={component.name} className="p-5" spotlightColor={spotlightTint}>
                <p className="text-sm font-medium text-[var(--text-primary)]">{component.name}</p>
                <p className={cn("mt-1 text-sm capitalize", statusClass(component.status))}>
                  {healthLabel(component.status)}
                </p>
                {component.detail ? (
                  <p className="mt-2 text-xs text-[var(--text-subtle)]">{component.detail}</p>
                ) : null}
              </SpotlightCard>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-4 text-base font-medium text-[var(--text-primary)]">
          {t("dashboard.kbOverviewTitle")}
        </h2>
        <div className={LAYOUT.statGrid}>
          {kbStats.map((stat) => (
            <GlassCard key={stat.label} className="p-5">
              <p className="text-xs text-[var(--text-muted)]">{stat.label}</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                {stat.value}
              </p>
            </GlassCard>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
