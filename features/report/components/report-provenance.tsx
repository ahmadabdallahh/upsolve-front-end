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
  const { metadata, analysisWindow } = report;
  const windowRange = `${formatDate(analysisWindow.startAt)} — ${formatDate(analysisWindow.endAt)}`;
  const sameWindow =
    metadata.analysisWindow.startAt === analysisWindow.startAt &&
    metadata.analysisWindow.endAt === analysisWindow.endAt;
  const windowRows: [string, string][] = sameWindow
    ? [["Analysis window", windowRange]]
    : [
        [
          "Metadata analysis window",
          `${formatDate(metadata.analysisWindow.startAt)} — ${formatDate(metadata.analysisWindow.endAt)}`,
        ],
        ["Report analysis window", windowRange],
      ];
  return (
    <ReportSection
      id="provenance"
      index="09"
      eyebrow="Report metadata"
      title="Provenance & versions"
      description="Source counts, schema versions, and AI model metadata captured with this report."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <ProvenanceGroup
          title="Source & window"
          rows={[
            ["Analysis ID", metadata.analysisId],
            ["Codeforces username", analysis.codeforcesUsername],
            ["Requested at", formatDate(analysis.createdAt)],
            ["Started at", formatDate(analysis.startedAt)],
            ["Generated at", formatDate(metadata.generatedAt)],
            ...windowRows,
            ["Source provider", metadata.source.provider],
            ["Source handle", metadata.source.handle],
            ["Submissions fetched", formatNumber(metadata.source.submissionsFetched)],
            ["Rating changes fetched", formatNumber(metadata.source.ratingChangesFetched)],
          ]}
        />
        <ProvenanceGroup
          title="Versions & AI"
          rows={[
            ["Schema version", report.schemaVersion],
            ["Metric version", metadata.metricVersion],
            ["AI provider", metadata.ai.provider],
            ["AI model", metadata.ai.model],
            ["Prompt version", metadata.ai.promptVersion],
          ]}
        />
      </div>
    </ReportSection>
  );
}
