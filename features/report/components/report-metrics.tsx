"use client";

import { useTranslations } from "next-intl";
import { formatDuration, formatPercent } from "@/lib/utils";
import type { AnalysisReport } from "@/lib/api/contracts";
import { ReportSection, Panel } from "./report-ui";
import { formatNumber } from "../helpers";

type MetricRow = { label: string; value: string };

function MetricList({ title, rows }: { title: string; rows: MetricRow[] }) {
  return (
    <Panel className="grid content-start">
      <h3 className="border-b border-[var(--line-2)] px-4 py-3 font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        {title}
      </h3>
      <dl className="divide-y divide-[var(--line)]">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-sm"
          >
            <dt className="text-[var(--text-2)]">{row.label}</dt>
            <dd className="mono-number text-end font-medium text-[var(--text)]">{row.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export function ReportMetrics({ report }: { report: AnalysisReport }) {
  const t = useTranslations("Report.metrics");
  const { activityMetrics, performanceMetrics, consistencyMetrics } = report;
  const cards = [
    {
      label: t("submissions"),
      value: formatNumber(activityMetrics.submissionCount),
      note: t("submissionsNote", {
        accepted: formatNumber(activityMetrics.acceptedSubmissionCount),
      }),
    },
    {
      label: t("acceptanceRate"),
      value: formatPercent(activityMetrics.submissionAcceptanceRate),
      note: t("acceptanceRateNote"),
    },
    {
      label: t("problemsSolved"),
      value: formatNumber(activityMetrics.uniqueProblemsSolved),
      note: t("problemsSolvedNote", {
        attempted: formatNumber(activityMetrics.uniqueProblemsAttempted),
      }),
    },
    {
      label: t("solveRate"),
      value: formatPercent(activityMetrics.uniqueProblemSolveRate),
      note: t("solveRateNote"),
    },
    {
      label: t("activeDays"),
      value: formatNumber(activityMetrics.activeDays),
      note: t("activeDaysNote", { observed: formatNumber(activityMetrics.observedDays) }),
    },
    {
      label: t("contests"),
      value: formatNumber(performanceMetrics.contestCount),
      note: t("contestsNote"),
    },
  ];

  const activityRows: MetricRow[] = [
    { label: t("rowSubmissions"), value: formatNumber(activityMetrics.submissionCount) },
    {
      label: t("rowAcceptedSubmissions"),
      value: formatNumber(activityMetrics.acceptedSubmissionCount),
    },
    {
      label: t("rowFailedSubmissions"),
      value: formatNumber(activityMetrics.failedSubmissionCount),
    },
    {
      label: t("rowUnjudgedSubmissions"),
      value: formatNumber(activityMetrics.unjudgedSubmissionCount),
    },
    {
      label: t("rowNonAcceptedSubmissions"),
      value: formatNumber(activityMetrics.nonAcceptedSubmissionCount),
    },
    {
      label: t("rowUniqueAttempted"),
      value: formatNumber(activityMetrics.uniqueProblemsAttempted),
    },
    { label: t("rowUniqueSolved"), value: formatNumber(activityMetrics.uniqueProblemsSolved) },
    { label: t("rowActiveDays"), value: formatNumber(activityMetrics.activeDays) },
    { label: t("rowObservedDays"), value: formatNumber(activityMetrics.observedDays) },
    {
      label: t("rowSubmissionAcceptanceRate"),
      value: formatPercent(activityMetrics.submissionAcceptanceRate),
    },
    {
      label: t("rowUniqueProblemSolveRate"),
      value: formatPercent(activityMetrics.uniqueProblemSolveRate),
    },
  ];

  const performanceRows: MetricRow[] = [
    {
      label: t("rowAvgAcceptedAttempts"),
      value: formatNumber(performanceMetrics.averageAcceptedAttemptsPerSolvedProblem, {
        maximumFractionDigits: 2,
      }),
    },
    {
      label: t("rowMedianAcceptedAttempts"),
      value: formatNumber(performanceMetrics.medianAcceptedAttemptsPerSolvedProblem, {
        maximumFractionDigits: 2,
      }),
    },
    {
      label: t("rowAvgSolveDuration"),
      value: formatDuration(performanceMetrics.averageSolveDurationSeconds),
    },
    { label: t("rowContestCount"), value: formatNumber(performanceMetrics.contestCount) },
  ];

  const consistencyRows: MetricRow[] = [
    { label: t("rowActiveDays"), value: formatNumber(consistencyMetrics.activeDays) },
    { label: t("rowObservedDays"), value: formatNumber(consistencyMetrics.observedDays) },
    {
      label: t("rowLongestStreak"),
      value: t("rowLongestStreakValue", { days: consistencyMetrics.longestActiveStreakDays }),
    },
    { label: t("rowActiveDayRatio"), value: formatPercent(consistencyMetrics.activeDayRatio) },
    {
      label: t("rowAvgSubmissionsPerActiveDay"),
      value: formatNumber(consistencyMetrics.averageSubmissionsPerActiveDay, {
        maximumFractionDigits: 2,
      }),
    },
    {
      label: t("rowMedianDaysBetweenActiveDays"),
      value: formatNumber(consistencyMetrics.medianDaysBetweenActiveDays, {
        maximumFractionDigits: 2,
      }),
    },
  ];

  return (
    <ReportSection
      id="metrics"
      index="01"
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t("description")}
    >
      <dl className="grid gap-0 border border-[var(--line-2)] bg-[var(--surface)] sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, index) => (
          <div
            key={card.label}
            className="grid gap-1 border-b border-[var(--line)] p-5 sm:[&:nth-child(n+2)]:border-s sm:[&:nth-child(n+2)]:border-[var(--line)] lg:[&:nth-child(3n+1)]:border-s-0 lg:last:border-b-0"
          >
            <dt className="flex items-baseline justify-between font-mono text-label-strong uppercase tracking-[0.12em] text-[var(--muted)]">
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
        <MetricList title={t("activityTitle")} rows={activityRows} />
        <MetricList title={t("performanceTitle")} rows={performanceRows} />
        <MetricList title={t("consistencyTitle")} rows={consistencyRows} />
      </div>
    </ReportSection>
  );
}
