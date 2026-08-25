// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** MCP 网关管理：启停、状态、协议冒烟。 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/api/client";
import GlassCard from "@/components/glass/GlassCard";
import GlassButton from "@/components/glass/GlassButton";
import CodeSnippet from "@/components/glass/CodeSnippet";
import PageHeader from "@/components/glass/PageHeader";
import PageShell from "@/components/glass/PageShell";
import { GlassSwitch } from "@/components/glass/GlassForm/GlassSwitch";
import { GlassInput } from "@/components/glass/GlassForm/GlassInput";
import { GlassPasswordInput } from "@/components/glass/GlassForm/GlassPasswordInput";
import { useToast } from "@/components/glass/GlassToast";
import { cn } from "@/lib/utils";
import { buildMcpClientConfigJson, resolveMcpPublicUrl } from "./mcpClientConfig";

interface McpGatewayStatus {
  enabled: boolean;
  public_base_url: string | null;
  internal_base_url: string;
  redis_sync_ok: boolean;
  probe: {
    reachable: boolean;
    latency_ms: number | null;
    tool_names: string[];
  };
}

interface SmokeTestResult {
  success: boolean;
  duration_ms: number;
  tools: string[];
  sample_retrieve?: {
    success: boolean;
    document_ids: string[];
    latency_ms?: number | null;
    error?: string | null;
  } | null;
  error?: { code: string; message: string } | null;
}

function StatusPill({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "ok" | "warn" | "muted" | "danger";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        tone === "ok" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
        tone === "warn" && "bg-amber-500/15 text-amber-800 dark:text-amber-200",
        tone === "danger" && "bg-red-500/15 text-red-700 dark:text-red-300",
        tone === "muted" && "bg-[var(--bg-elevated)] text-[var(--text-muted)]",
      )}
    >
      {children}
    </span>
  );
}

export default function McpGatewayPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [apiKey, setApiKey] = useState("");
  const [keyLabel, setKeyLabel] = useState("");
  const [runSampleRetrieve, setRunSampleRetrieve] = useState(false);
  const [sampleQuery, setSampleQuery] = useState("test");
  const [smokeResult, setSmokeResult] = useState<SmokeTestResult | null>(null);
  const [publicUrlDraft, setPublicUrlDraft] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["mcp-gateway-status"],
    queryFn: async () => (await api.get<McpGatewayStatus>("/admin/mcp/status")).data,
  });

  const pageOrigin = typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1:8080";
  const resolvedMcpUrl = useMemo(() => {
    if (!data) return "";
    return resolveMcpPublicUrl(data.public_base_url, pageOrigin);
  }, [data, pageOrigin]);
  const mcpClientConfigJson = useMemo(() => {
    if (!resolvedMcpUrl) return "";
    return buildMcpClientConfigJson(resolvedMcpUrl);
  }, [resolvedMcpUrl]);
  const mcpUrlFromSystemConfig = Boolean(data?.public_base_url?.trim());

  useEffect(() => {
    if (data) {
      setPublicUrlDraft(data.public_base_url ?? "");
    }
  }, [data?.public_base_url]);

  const toggleMutation = useMutation({
    mutationFn: async (enabled: boolean) =>
      (await api.patch<McpGatewayStatus>("/admin/mcp/enabled", { enabled })).data,
    onSuccess: () => {
      toast.success(t("mcpGateway.toggleSuccess"));
      queryClient.invalidateQueries({ queryKey: ["mcp-gateway-status"] });
    },
    onError: () => toast.error(t("mcpGateway.toggleFailed")),
  });

  const publicUrlMutation = useMutation({
    mutationFn: async (public_base_url: string) =>
      (
        await api.patch<McpGatewayStatus>("/admin/mcp/public-base-url", {
          public_base_url: public_base_url.trim() || "",
        })
      ).data,
    onSuccess: () => {
      toast.success(t("mcpGateway.publicUrlSaveSuccess"));
      queryClient.invalidateQueries({ queryKey: ["mcp-gateway-status"] });
    },
    onError: () => toast.error(t("mcpGateway.publicUrlSaveFailed")),
  });

  const smokeMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<SmokeTestResult>("/admin/mcp/smoke-test", {
          api_key: apiKey,
          key_label: keyLabel.trim() || undefined,
          run_sample_retrieve: runSampleRetrieve,
          sample_query: sampleQuery.trim() || undefined,
        })
      ).data,
    onSuccess: (result) => {
      setSmokeResult(result);
      if (result.success) {
        toast.success(t("mcpGateway.smokeSuccess"));
      } else {
        toast.error(t("mcpGateway.smokeFailed"));
      }
    },
    onError: () => toast.error(t("mcpGateway.smokeFailed")),
  });

  const onSmokeSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!apiKey.trim()) {
      toast.error(t("mcpGateway.smokeKeyRequired"));
      return;
    }
    smokeMutation.mutate();
  };

  if (isLoading) {
    return (
      <PageShell>
        <PageHeader title={t("mcpGateway.title")} subtitle={t("mcpGateway.subtitle")} />
      </PageShell>
    );
  }

  if (isError || !data) {
    return (
      <PageShell>
        <PageHeader title={t("mcpGateway.title")} subtitle={t("mcpGateway.subtitle")} />
        <p className="text-sm text-[var(--text-muted)]">{t("mcpGateway.loadFailed")}</p>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader title={t("mcpGateway.title")} subtitle={t("mcpGateway.subtitle")} />

      <GlassCard className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <GlassSwitch
            label={t("mcpGateway.enableLabel")}
            checked={data.enabled}
            disabled={toggleMutation.isPending}
            onCheckedChange={(checked) => toggleMutation.mutate(checked)}
            className="mb-0"
          />
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={data.enabled ? "ok" : "muted"}>
              {data.enabled ? t("mcpGateway.enabled") : t("mcpGateway.disabled")}
            </StatusPill>
            {!data.redis_sync_ok ? (
              <StatusPill tone="warn">{t("mcpGateway.redisSyncWarn")}</StatusPill>
            ) : null}
            <StatusPill tone={data.probe.reachable ? "ok" : "danger"}>
              {data.probe.reachable
                ? t("mcpGateway.probeReachable")
                : t("mcpGateway.probeUnreachable")}
              {data.probe.latency_ms != null
                ? ` · ${t("mcpGateway.probeLatency", { ms: data.probe.latency_ms })}`
                : null}
            </StatusPill>
          </div>
        </div>

        <div className="mt-3 grid gap-3 border-t border-[var(--glass-border)] pt-3 text-sm md:grid-cols-2">
          <div className="min-w-0 md:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                {t("mcpGateway.publicUrl")}
              </span>
              <StatusPill tone="muted">
                {mcpUrlFromSystemConfig
                  ? t("mcpGateway.publicUrlSourceConfig")
                  : t("mcpGateway.publicUrlSourcePage")}
              </StatusPill>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{t("mcpGateway.publicUrlEditHint")}</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <GlassInput
                  label={t("mcpGateway.publicUrlInputLabel")}
                  value={publicUrlDraft}
                  onChange={(event) => setPublicUrlDraft(event.target.value)}
                  placeholder={resolvedMcpUrl}
                />
              </div>
              <GlassButton
                type="button"
                disabled={publicUrlMutation.isPending}
                className="shrink-0 sm:mb-0.5"
                onClick={() => publicUrlMutation.mutate(publicUrlDraft)}
              >
                {t("mcpGateway.publicUrlSave")}
              </GlassButton>
            </div>
            <div className="mt-1 break-all font-mono text-xs text-[var(--text-muted)]">
              {t("mcpGateway.publicUrlEffective")}: {resolvedMcpUrl}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[var(--text-primary)]">
              {t("mcpGateway.internalUrl")}
            </div>
            <div className="mt-0.5 break-all font-mono text-xs text-[var(--text-muted)]">
              {data.internal_base_url}
            </div>
          </div>
        </div>

        {data.probe.tool_names.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--glass-border)] pt-3">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {t("mcpGateway.tools")}
            </span>
            {data.probe.tool_names.map((name) => (
              <span
                key={name}
                className="rounded-md border border-[var(--glass-border)] bg-[var(--bg-elevated)]/60 px-2 py-0.5 font-mono text-xs text-[var(--text-muted)]"
              >
                {name}
              </span>
            ))}
          </div>
        ) : null}
      </GlassCard>

      <GlassCard className="mt-4 space-y-3 p-4">
        <div>
          <h2 className="text-sm font-medium text-[var(--text-primary)]">
            {t("mcpGateway.configTitle")}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
            {t("mcpGateway.configHint")} {t("mcpGateway.authHint")}
          </p>
        </div>
        <CodeSnippet language="json" code={mcpClientConfigJson} />
      </GlassCard>

      <GlassCard className="mt-4 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">
            {t("mcpGateway.smokeTitle")}
          </h2>
          <p className="max-w-2xl text-xs text-[var(--text-muted)]">{t("mcpGateway.smokeHint")}</p>
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-2 lg:items-stretch">
          <form className="flex min-w-0 flex-col gap-3" onSubmit={onSmokeSubmit}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <GlassPasswordInput
                  label={t("mcpGateway.smokeApiKey")}
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                  autoComplete="off"
                />
              </div>
              <GlassInput
                label={t("mcpGateway.smokeKeyLabel")}
                value={keyLabel}
                onChange={(event) => setKeyLabel(event.target.value)}
              />
              <div className="flex items-end pb-0.5 sm:justify-end">
                <GlassButton type="submit" disabled={smokeMutation.isPending} className="w-full sm:w-auto">
                  {t("mcpGateway.smokeRun")}
                </GlassButton>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--glass-border)] pt-3">
              <GlassSwitch
                label={t("mcpGateway.smokeRunRetrieve")}
                checked={runSampleRetrieve}
                onCheckedChange={setRunSampleRetrieve}
                className="shrink-0"
              />
              {runSampleRetrieve ? (
                <div className="min-w-[10rem] flex-1">
                  <GlassInput
                    label={t("mcpGateway.smokeSampleQuery")}
                    value={sampleQuery}
                    onChange={(event) => setSampleQuery(event.target.value)}
                  />
                </div>
              ) : null}
            </div>
          </form>

          <div
            className={cn(
              "min-h-[8rem] rounded-lg border text-sm lg:min-h-0",
              smokeResult
                ? "border-[var(--glass-border)] bg-[var(--glass-bg)] p-3"
                : "flex items-center justify-center border-dashed border-[var(--glass-border)] bg-[var(--bg-elevated)]/30 p-4",
            )}
          >
            {smokeResult ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone={smokeResult.success ? "ok" : "danger"}>
                    {smokeResult.success ? t("mcpGateway.smokeSuccess") : t("mcpGateway.smokeFailed")}
                  </StatusPill>
                  <span className="text-xs text-[var(--text-muted)]">
                    {t("mcpGateway.smokeDuration", { ms: smokeResult.duration_ms })}
                  </span>
                </div>
                {smokeResult.tools.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-xs text-[var(--text-primary)]">{t("mcpGateway.smokeTools")}</span>
                    {smokeResult.tools.map((tool) => (
                      <span
                        key={tool}
                        className="rounded-md border border-[var(--glass-border)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-muted)]"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                ) : null}
                {smokeResult.error ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    {t("mcpGateway.smokeErrorCode", { code: smokeResult.error.code })}:{" "}
                    {smokeResult.error.message}
                  </p>
                ) : null}
                {smokeResult.sample_retrieve ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    retrieve:{" "}
                    {smokeResult.sample_retrieve.success
                      ? smokeResult.sample_retrieve.document_ids.join(", ") || "—"
                      : smokeResult.sample_retrieve.error}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="text-center text-xs text-[var(--text-subtle)]">
                {t("mcpGateway.smokeResultPlaceholder")}
              </p>
            )}
          </div>
        </div>
      </GlassCard>
    </PageShell>
  );
}
