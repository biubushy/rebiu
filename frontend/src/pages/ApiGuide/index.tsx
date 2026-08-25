// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 知识库外部 v1 API 调用指南：按用途分 Tab，内容与 OpenAPI 一致。 */

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useParams } from "react-router-dom";
import { api } from "@/api/client";
import PageHeader from "@/components/glass/PageHeader";
import PageShell from "@/components/glass/PageShell";
import SubPillNav from "@/components/glass/SubPillNav";
import { kbSubNavItems } from "@/constants/kbSubNav";
import { GuideTabPanel } from "./GuidePanels";
import { GuideTabNav } from "./GuideUi";
import type { GuideTabId } from "./guideConstants";
import { useGuideExamples } from "./useGuideExamples";

interface KnowledgeBaseDetail {
  id: string;
  name: string;
  status: string;
}

export default function ApiGuidePage() {
  const { t } = useTranslation();
  const { kbId } = useParams<{ kbId: string }>();
  const { pathname } = useLocation();
  const [activeTab, setActiveTab] = useState<GuideTabId>("quickstart");

  const { data: kb } = useQuery({
    queryKey: ["knowledge-base", kbId],
    enabled: Boolean(kbId),
    queryFn: async () =>
      (await api.get<KnowledgeBaseDetail>(`/admin/knowledge-bases/${kbId}`)).data,
  });

  const origin = typeof window !== "undefined" ? window.location.origin : "https://your-host";
  const examples = useGuideExamples(origin, kbId, kb?.name);

  if (!kbId) {
    return null;
  }

  return (
    <PageShell compact>
      <SubPillNav items={kbSubNavItems(kbId, t)} activeHref={pathname} />
      <PageHeader
        animated={false}
        title={t("apiGuide.title")}
        subtitle={
          kb
            ? t("apiGuide.subtitleWithKb", { name: kb.name })
            : t("apiGuide.subtitle")
        }
      />

      <div className="space-y-4">
        <GuideTabNav activeTab={activeTab} onTabChange={setActiveTab} />
        <GuideTabPanel tab={activeTab} kbId={kbId} origin={origin} examples={examples} />
      </div>
    </PageShell>
  );
}
