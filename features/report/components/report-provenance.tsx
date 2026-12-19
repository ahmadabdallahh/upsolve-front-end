"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Analysis, AnalysisReport } from "@/lib/api/contracts";
import { formatDate } from "@/lib/utils";
import { ReportSection, Panel } from "./report-ui";
import { formatNumber } from "../helpers";

function ProvenanceGroup({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <Panel>
      <h3 className="border-b border-[var(--line-2)] px-4 py-3 font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        {title}
      </h3>
      <dl className="divide-y divide-[var(--line)]">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid gap-1 px-4 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:gap-4"
          >
            <dt className="text-[var(--text-2)]">{label}</dt>
            <dd dir="ltr" className="break-words font-mono text-xs text-[var(--text)] sm:text-end">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export function ReportProvenance({
  analysis,
  report,
}: {
  analysis: Analysis;
  report: AnalysisReport;
}) {
  const t = useTranslations("Report.provenance");
  const locale = useLocale();
  const { metadata, analysisWindow } = report;
  const windowRange = `${formatDate(analysisWindow.startAt, undefined, locale)} — ${formatDate(analysisWindow.endAt, undefined, locale)}`;
  const sameWindow =
    metadata.analysisWindow.startAt === analysisWindow.startAt &&
    metadata.analysisWindow.endAt === analysisWindow.endAt;
  const windowRows: [string, string][] = sameWindow
    ? [[t("analysisWindow"), windowRange]]
    : [
        [
          t("metadataWindow"),
          `${formatDate(metadata.analysisWindow.startAt, undefined, locale)} — ${formatDate(metadata.analysisWindow.endAt, undefined, locale)}`,
        ],
        [t("reportWindow"), windowRange],
      ];
  return (
    <ReportSection
      id="provenance"
      index="11"
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t("description")}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <ProvenanceGroup
          title={t("sourceWindow")}
          rows={[
            [t("analysisId"), metadata.analysisId],
            [t("codeforcesUsername"), analysis.codeforcesUsername],
            [t("requestedAt"), formatDate(analysis.createdAt, undefined, locale)],
            [t("startedAt"), formatDate(analysis.startedAt, undefined, locale)],
            [t("generatedAt"), formatDate(metadata.generatedAt, undefined, locale)],
            ...windowRows,
            [t("sourceProvider"), metadata.source.provider],
            [t("sourceHandle"), metadata.source.handle],
            [t("submissionsFetched"), formatNumber(metadata.source.submissionsFetched)],
            [t("ratingChangesFetched"), formatNumber(metadata.source.ratingChangesFetched)],
          ]}
        />
        <ProvenanceGroup
          title={t("versionsAi")}
          rows={[
            [t("schemaVersion"), report.schemaVersion],
            [t("metricVersion"), metadata.metricVersion],
            [t("aiProvider"), metadata.ai.provider],
            [t("aiModel"), metadata.ai.model],
            [t("promptVersion"), metadata.ai.promptVersion],
          ]}
        />
      </div>
    </ReportSection>
  );
}
