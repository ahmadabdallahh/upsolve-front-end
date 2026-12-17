"use client";

import { useTranslations } from "next-intl";
import type { Analysis, AnalysisReport } from "@/lib/api/contracts";
import { formatDate } from "@/lib/utils";
import { ReportSection, Panel } from "./report-ui";
import { formatNumber } from "../helpers";

function ProvenanceGroup({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <Panel>
      <h3 className="border-b border-[var(--line-2)] px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        {title}
      </h3>
      <dl className="divide-y divide-[var(--line)]">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 px-4 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:gap-4">
            <dt className="text-[var(--text-2)]">{label}</dt>
            <dd className="break-words font-mono text-xs text-[var(--text)] sm:text-right">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export function ReportProvenance({ analysis, report }: { analysis: Analysis; report: AnalysisReport }) {
  const t = useTranslations("Report.provenance");
  const { metadata, analysisWindow } = report;
  const windowRange = `${formatDate(analysisWindow.startAt)} — ${formatDate(analysisWindow.endAt)}`;
  const sameWindow =
    metadata.analysisWindow.startAt === analysisWindow.startAt &&
    metadata.analysisWindow.endAt === analysisWindow.endAt;
  const windowRows: [string, string][] = sameWindow
    ? [[t("analysisWindow"), windowRange]]
    : [
        [
          t("metadataWindow"),
          `${formatDate(metadata.analysisWindow.startAt)} — ${formatDate(metadata.analysisWindow.endAt)}`,
        ],
        [t("reportWindow"), windowRange],
      ];
  return (
    <ReportSection
      id="provenance"
      index="09"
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
            [t("requestedAt"), formatDate(analysis.createdAt)],
            [t("startedAt"), formatDate(analysis.startedAt)],
            [t("generatedAt"), formatDate(metadata.generatedAt)],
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
