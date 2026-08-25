// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 调用指南各 Tab 正文。 */

import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import CodeSnippet from "@/components/glass/CodeSnippet";
import type { GuideTabId } from "./guideConstants";
import {
  adminVsV1Rows,
  catalogQueryRows,
  catalogResponseRows,
  errorCodeRows,
  retrieveRequestRows,
  retrieveResponseRows,
} from "./guideLocale";
import { FieldTable, GuideSection, MutedP, SubtleP } from "./GuideUi";
import type { useGuideExamples } from "./useGuideExamples";

type Examples = ReturnType<typeof useGuideExamples>;

function tableCols(t: ReturnType<typeof useTranslation>["t"]) {
  return {
    field5: [
      t("apiGuide.table.field"),
      t("apiGuide.table.type"),
      t("apiGuide.table.required"),
      t("apiGuide.table.default"),
      t("apiGuide.table.note"),
    ],
    field2: [t("apiGuide.table.field"), t("apiGuide.table.note")],
    param5: [
      t("apiGuide.table.param"),
      t("apiGuide.table.type"),
      t("apiGuide.table.required"),
      t("apiGuide.table.default"),
      t("apiGuide.table.note"),
    ],
    endpoint: [t("apiGuide.table.item"), t("apiGuide.table.value")],
    compare: [t("apiGuide.table.capability"), t("apiGuide.table.admin"), t("apiGuide.table.v1")],
    errors: [t("apiGuide.table.http"), t("apiGuide.table.code"), t("apiGuide.table.note")],
  };
}

export function GuideTabPanel({
  tab,
  kbId,
  origin,
  examples,
}: {
  tab: GuideTabId;
  kbId: string;
  origin: string;
  examples: Examples;
}) {
  const { t } = useTranslation();
  const cols = tableCols(t);
  const p = "apiGuide.panels";

  switch (tab) {
    case "quickstart":
      return (
        <div className="space-y-4">
          <GuideSection title={t(`${p}.quickstart.audienceTitle`)}>
            <MutedP>
              {t(`${p}.quickstart.audienceBeforeV1`)}{" "}
              <strong className="text-[var(--text-primary)]">{t(`${p}.quickstart.audienceV1`)}</strong>
              {t(`${p}.quickstart.audienceMid`)}{" "}
              <strong className="text-[var(--text-primary)]">{t(`${p}.quickstart.audienceJwt`)}</strong>
              {t(`${p}.quickstart.audienceAfter`)}
            </MutedP>
          </GuideSection>

          <GuideSection title={t(`${p}.quickstart.prerequisitesTitle`)}>
            <ol className="list-inside list-decimal space-y-2 text-sm text-[var(--text-muted)]">
              <li>
                {t(`${p}.quickstart.prereq1Before`)}{" "}
                <Link
                  to={`/knowledge-bases/${kbId}/api-keys`}
                  className="text-[var(--text-primary)] underline underline-offset-2"
                >
                  API Key
                </Link>{" "}
                {t(`${p}.quickstart.prereq1After`)}
              </li>
              <li>{t(`${p}.quickstart.prereq2`)}</li>
              <li>
                {t(`${p}.quickstart.prereq3Before`)}
                <span className="font-mono text-xs text-[var(--text-primary)]">{kbId}</span>
                {t(`${p}.quickstart.prereq3After`)}
              </li>
            </ol>
          </GuideSection>

          <GuideSection title={t(`${p}.quickstart.mcpSectionTitle`)}>
            <MutedP>
              {t(`${p}.quickstart.mcpSectionBody`)}{" "}
              <Link
                to="/mcp-gateway"
                className="text-[var(--text-primary)] underline underline-offset-2"
              >
                {t(`${p}.quickstart.mcpGatewayLink`)}
              </Link>
            </MutedP>
          </GuideSection>

          <GuideSection title={t(`${p}.quickstart.endpointsTitle`)}>
            <FieldTable
              columns={cols.endpoint}
              rows={[
                [t(`${p}.endpoints.baseUrl`), origin],
                [t(`${p}.endpoints.health`), t(`${p}.endpoints.healthValue`, { origin })],
                [t(`${p}.endpoints.retrieve`), t(`${p}.endpoints.retrieveValue`, { origin })],
                [t(`${p}.endpoints.catalog`), t(`${p}.endpoints.catalogValue`, { origin })],
                [t(`${p}.endpoints.content`), t(`${p}.endpoints.contentValue`, { origin })],
                [t(`${p}.endpoints.download`), t(`${p}.endpoints.downloadValue`, { origin })],
                [t(`${p}.endpoints.auth`), t(`${p}.endpoints.authValue`)],
                [t(`${p}.endpoints.openapi`), t(`${p}.endpoints.openapiValue`, { origin })],
              ]}
            />
          </GuideSection>

          <GuideSection title={t(`${p}.quickstart.firstRetrieveTitle`)}>
            <MutedP>{t(`${p}.quickstart.firstRetrieveBody`)}</MutedP>
            <CodeSnippet language="bash" code={examples.curlRetrieve} />
            <SubtleP>{t(`${p}.quickstart.firstRetrieveEmpty`)}</SubtleP>
            <CodeSnippet language="bash" code={examples.curlHealth} />
          </GuideSection>
        </div>
      );

    case "retrieve":
      return (
        <div className="space-y-4">
          <GuideSection title={t(`${p}.quickstart.retrieveSectionTitle`)}>
            <MutedP>{t(`${p}.quickstart.retrieveIntro`)}</MutedP>
            <SubtleP>{t(`${p}.quickstart.retrieveDefaults`)}</SubtleP>
          </GuideSection>

          <GuideSection title={t(`${p}.quickstart.requestBodyTitle`)}>
            <FieldTable columns={cols.field5} rows={retrieveRequestRows(t).map((r) => [...r])} />
            <CodeSnippet language="json" code={JSON.stringify(examples.requestBody, null, 2)} />
          </GuideSection>

          <GuideSection title={t(`${p}.quickstart.response200Title`)}>
            <FieldTable columns={cols.field2} rows={retrieveResponseRows(t).map((r) => [...r])} />
            <CodeSnippet language="json" code={JSON.stringify(examples.responseBody, null, 2)} />
          </GuideSection>

          <GuideSection title={t(`${p}.quickstart.examplesTitle`)}>
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
                  {t(`${p}.quickstart.exampleCurl`)}
                </p>
                <CodeSnippet language="bash" code={examples.curlRetrieve} />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
                  {t(`${p}.quickstart.exampleFetch`)}
                </p>
                <CodeSnippet language="javascript" code={examples.fetchRetrieve} />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
                  {t(`${p}.quickstart.examplePython`)}
                </p>
                <CodeSnippet language="python" code={examples.pythonRetrieve} />
              </div>
            </div>
          </GuideSection>
        </div>
      );

    case "catalog":
      return (
        <div className="space-y-4">
          <GuideSection title={t(`${p}.catalog.getTitle`)}>
            <MutedP>
              {t(`${p}.catalog.getIntro1Before`)}{" "}
              <span className="font-mono">{t(`${p}.catalog.getIntro1Mid`)}</span>
              {t(`${p}.catalog.getIntro1After`)}
            </MutedP>
            <MutedP>
              {t(`${p}.catalog.getIntro2Before`)}{" "}
              <span className="font-mono">status=ready</span>
              {t(`${p}.catalog.getIntro2After`)}
            </MutedP>
          </GuideSection>

          <GuideSection title={t(`${p}.catalog.queryParamsTitle`)}>
            <FieldTable columns={cols.param5} rows={catalogQueryRows(t).map((r) => [...r])} />
          </GuideSection>

          <GuideSection title={t(`${p}.catalog.response200Title`)}>
            <FieldTable columns={cols.field2} rows={catalogResponseRows(t).map((r) => [...r])} />
            <CodeSnippet language="json" code={JSON.stringify(examples.listResponseBody, null, 2)} />
          </GuideSection>

          <GuideSection title={t(`${p}.catalog.vsBrowseTitle`)}>
            <FieldTable columns={cols.compare} rows={adminVsV1Rows(t).map((r) => [...r])} />
            <SubtleP>{t(`${p}.catalog.vsBrowseFoot`)}</SubtleP>
          </GuideSection>

          <GuideSection title={t(`${p}.quickstart.examplesTitle`)}>
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
                  {t(`${p}.catalog.examplePrefix`)}
                </p>
                <CodeSnippet language="bash" code={examples.curlList} />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
                  {t(`${p}.catalog.examplePaginate`)}
                </p>
                <CodeSnippet language="bash" code={examples.curlListPaginate} />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
                  {t(`${p}.catalog.examplePython`)}
                </p>
                <CodeSnippet language="python" code={examples.pythonList} />
              </div>
            </div>
            <SubtleP>{t(`${p}.catalog.rateLimitNote`)}</SubtleP>
          </GuideSection>
        </div>
      );

    case "download":
      return (
        <div className="space-y-4">
          <GuideSection title={t(`${p}.content.getTitle`)}>
            <MutedP>{t(`${p}.content.getIntro`)}</MutedP>
            <CodeSnippet language="json" code={JSON.stringify(examples.contentResponseBody, null, 2)} />
            <CodeSnippet language="bash" code={examples.curlContent} />
          </GuideSection>

          <GuideSection title={t(`${p}.download.getTitle`)}>
            <MutedP>{t(`${p}.download.getIntro1`)}</MutedP>
            <MutedP>
              {t(`${p}.download.getIntro2Before`)}{" "}
              <strong>{t(`${p}.download.getIntro2Strong`)}</strong>
              {t(`${p}.download.getIntro2After`, {
                url: examples.contentResponseBody.download_url ?? "",
              })}
            </MutedP>
          </GuideSection>

          <GuideSection title={t(`${p}.download.whenTitle`)}>
            <ul className="list-inside list-disc space-y-1.5 text-sm text-[var(--text-muted)]">
              <li>{t(`${p}.download.whenTruncated`)}</li>
              <li>{t(`${p}.download.whenBinary`)}</li>
              <li>{t(`${p}.download.whenAgent`)}</li>
            </ul>
          </GuideSection>

          <GuideSection title={t(`${p}.download.exampleTitle`)}>
            <CodeSnippet language="bash" code={examples.curlDownload} />
            <SubtleP>{t(`${p}.download.adminNote`)}</SubtleP>
          </GuideSection>
        </div>
      );

    case "errors":
      return (
        <div className="space-y-4">
          <GuideSection title={t(`${p}.errors.structureTitle`)}>
            <MutedP>{t(`${p}.errors.structureBody`)}</MutedP>
            <FieldTable columns={cols.errors} rows={errorCodeRows(t).map((r) => [...r])} />
          </GuideSection>

          <GuideSection title={t(`${p}.errors.example503Title`)}>
            <CodeSnippet language="json" code={JSON.stringify(examples.errorBody, null, 2)} />
            <SubtleP>{t(`${p}.errors.retryHint`)}</SubtleP>
          </GuideSection>

          <GuideSection title={t(`${p}.errors.rateLimitTitle`)}>
            <MutedP>{t(`${p}.errors.rateLimitBody`)}</MutedP>
            <MutedP>{t(`${p}.errors.rateLimitEndpoints`)}</MutedP>
            <ul className="list-inside list-disc text-sm text-[var(--text-muted)]">
              <li>X-RateLimit-Limit</li>
              <li>X-RateLimit-Remaining</li>
              <li>X-RateLimit-Reset</li>
            </ul>
            <p className="pt-2 text-sm text-[var(--text-muted)]">{t(`${p}.errors.rateLimit429`)}</p>
            <CodeSnippet language="json" code={JSON.stringify(examples.rateLimitErrorBody, null, 2)} />
            <SubtleP>{t(`${p}.errors.rateLimitWait`)}</SubtleP>
          </GuideSection>
        </div>
      );

    case "rag":
      return (
        <div className="space-y-4">
          <GuideSection title={t(`${p}.rag.pipelineTitle`)}>
            <ol className="list-inside list-decimal space-y-2 text-sm text-[var(--text-muted)]">
              <li>
                <strong className="text-[var(--text-primary)]">{t(`${p}.rag.step1Optional`)}</strong>{" "}
                {t(`${p}.rag.step1`)}
              </li>
              <li>{t(`${p}.rag.step2`)}</li>
              <li>{t(`${p}.rag.step3`)}</li>
              <li>{t(`${p}.rag.step4`)}</li>
              <li>{t(`${p}.rag.step5`)}</li>
            </ol>
          </GuideSection>

          <GuideSection title={t(`${p}.rag.pseudoTitle`)}>
            <CodeSnippet language="javascript" code={examples.ragPseudo} />
          </GuideSection>

          <GuideSection title={t(`${p}.rag.practicesTitle`)}>
            <ul className="list-inside list-disc space-y-1.5 text-sm text-[var(--text-muted)]">
              <li>{t(`${p}.rag.practiceKey`)}</li>
              <li>{t(`${p}.rag.practiceTimeout`)}</li>
              <li>{t(`${p}.rag.practice503`)}</li>
              <li>{t(`${p}.rag.practiceScore`)}</li>
            </ul>
          </GuideSection>
        </div>
      );

    default:
      return null;
  }
}
