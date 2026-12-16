import { formatDuration, formatPercent } from "@/lib/utils";
import type { AnalysisReport } from "@/lib/api/contracts";
import { ReportSection, Panel } from "./report-ui";
import { formatNumber } from "../helpers";

type MetricRow = { label: string; value: string };

function MetricList({ title, rows }: { title: string; rows: MetricRow[] }) {
  return (
    <Panel className="grid content-start">
      <h3 className="border-b border-[var(--line-2)] px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        {title}
      </h3>
      <dl className="divide-y divide-[var(--line)]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-sm">
            <dt className="text-[var(--text-2)]">{row.label}</dt>
            <dd className="mono-number text-right font-medium text-[var(--text)]">{row.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export function ReportMetrics({ report }: { report: AnalysisReport }) {
  const { activityMetrics, performanceMetrics, consistencyMetrics } = report;
  const cards = [
    {
      label: "Submissions",
      value: formatNumber(activityMetrics.submissionCount),
      note: `${formatNumber(activityMetrics.acceptedSubmissionCount)} accepted`,
    },
    {
      label: "Acceptance rate",
      value: formatPercent(activityMetrics.submissionAcceptanceRate),
      note: "accepted / submissions",
    },
    {
      label: "Problems solved",
      value: formatNumber(activityMetrics.uniqueProblemsSolved),
      note: `of ${formatNumber(activityMetrics.uniqueProblemsAttempted)} attempted`,
    },
    {
      label: "Solve rate",
      value: formatPercent(activityMetrics.uniqueProblemSolveRate),
      note: "unique problems solved",
    },
    {
      label: "Active days",
      value: formatNumber(activityMetrics.activeDays),
      note: `of ${formatNumber(activityMetrics.observedDays)} observed`,
    },
    {
      label: "Contests",
      value: formatNumber(performanceMetrics.contestCount),
      note: "rated contests",
    },
  ];

  const activityRows: MetricRow[] = [
    { label: "Submissions", value: formatNumber(activityMetrics.submissionCount) },
    { label: "Accepted submissions", value: formatNumber(activityMetrics.acceptedSubmissionCount) },
    { label: "Failed submissions", value: formatNumber(activityMetrics.failedSubmissionCount) },
    { label: "Unjudged submissions", value: formatNumber(activityMetrics.unjudgedSubmissionCount) },
    { label: "Non-accepted submissions", value: formatNumber(activityMetrics.nonAcceptedSubmissionCount) },
    { label: "Unique problems attempted", value: formatNumber(activityMetrics.uniqueProblemsAttempted) },
    { label: "Unique problems solved", value: formatNumber(activityMetrics.uniqueProblemsSolved) },
    { label: "Active days", value: formatNumber(activityMetrics.activeDays) },
    { label: "Observed days", value: formatNumber(activityMetrics.observedDays) },
    { label: "Submission acceptance rate", value: formatPercent(activityMetrics.submissionAcceptanceRate) },
    { label: "Unique problem solve rate", value: formatPercent(activityMetrics.uniqueProblemSolveRate) },
  ];

  const performanceRows: MetricRow[] = [
    {
      label: "Avg. accepted attempts / solved problem",
      value: formatNumber(performanceMetrics.averageAcceptedAttemptsPerSolvedProblem, {
        maximumFractionDigits: 2,
      }),
    },
    {
      label: "Median accepted attempts / solved problem",
      value: formatNumber(performanceMetrics.medianAcceptedAttemptsPerSolvedProblem, {
        maximumFractionDigits: 2,
      }),
    },
    {
      label: "Avg. solve duration",
      value: formatDuration(performanceMetrics.averageSolveDurationSeconds),
    },
    { label: "Contest count", value: formatNumber(performanceMetrics.contestCount) },
  ];

  const consistencyRows: MetricRow[] = [
    { label: "Active days", value: formatNumber(consistencyMetrics.activeDays) },
    { label: "Observed days", value: formatNumber(consistencyMetrics.observedDays) },
    { label: "Longest active streak", value: `${formatNumber(consistencyMetrics.longestActiveStreakDays)} days` },
    { label: "Active day ratio", value: formatPercent(consistencyMetrics.activeDayRatio) },
    {
      label: "Avg. submissions / active day",
      value: formatNumber(consistencyMetrics.averageSubmissionsPerActiveDay, { maximumFractionDigits: 2 }),
    },
    {
      label: "Median days between active days",
      value: formatNumber(consistencyMetrics.medianDaysBetweenActiveDays, { maximumFractionDigits: 2 }),
    },
  ];

  return (
    <ReportSection
      id="metrics"
      index="01"
      eyebrow="Deterministic metrics"
      title="Performance snapshot"
      description="Key activity, solve-rate, and consistency metrics computed from validated Codeforces submissions."
    >
      <dl className="grid gap-0 border border-[var(--line-2)] bg-[var(--surface)] sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, index) => (
          <div
            key={card.label}
            className="grid gap-1 border-b border-[var(--line)] p-5 sm:[&:nth-child(2n)]:border-l sm:[&:nth-child(2n)]:border-[var(--line)] lg:[&:nth-child(2n)]:border-l-0 lg:[&:nth-child(3n)]:border-l lg:[&:nth-child(3n)]:border-[var(--line)] lg:last:border-b-0"
          >
            <dt className="flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
              <span>{card.label}</span>
              <span aria-hidden>{String(index + 1).padStart(2, "0")}</span>
            </dt>
            <dd className="mono-number text-[clamp(28px,3.2vw,40px)] font-extrabold leading-none tracking-[-0.045em]">
              {card.value}
            </dd>
            <dd className="text-xs text-[var(--text-2)]">{card.note}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-3">
        <MetricList title="Activity metrics" rows={activityRows} />
        <MetricList title="Performance metrics" rows={performanceRows} />
        <MetricList title="Consistency metrics" rows={consistencyRows} />
      </div>
    </ReportSection>
  );
}
