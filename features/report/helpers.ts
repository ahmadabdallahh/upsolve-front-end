import type { Analysis, AnalysisReport } from "@/lib/api/contracts";
import { formatPercent } from "@/lib/utils";

export type ReportViewState =
  | { kind: "loading" }
  | { kind: "in-progress"; status: "pending" | "processing" }
  | { kind: "terminated"; status: "failed" | "cancelled"; errorCode: string | null }
  | { kind: "missing-content" }
  | { kind: "ready"; report: AnalysisReport };

export function resolveReportState(analysis: Analysis | undefined): ReportViewState {
  if (!analysis) return { kind: "loading" };
  if (analysis.status === "pending" || analysis.status === "processing") {
    return { kind: "in-progress", status: analysis.status };
  }
  if (analysis.status === "failed" || analysis.status === "cancelled") {
    return { kind: "terminated", status: analysis.status, errorCode: analysis.errorCode };
  }
  if (!analysis.fullContent) return { kind: "missing-content" };
  return { kind: "ready", report: analysis.fullContent };
}

export type RateBarDatum = {
  label: string;
  rawRate: number | null;
  ratePercent: number;
  rateLabel: string;
};

export function toRateBarDatum(label: string, rate: number | null): RateBarDatum {
  const rawRate = rate === null ? null : Math.min(1, Math.max(0, rate));
  return {
    label,
    rawRate,
    ratePercent: rawRate === null ? 0 : rawRate * 100,
    rateLabel: formatPercent(rawRate),
  };
}

function compareRateBars(a: RateBarDatum, b: RateBarDatum) {
  if (a.rawRate === null && b.rawRate === null) return a.label.localeCompare(b.label);
  if (a.rawRate === null) return 1;
  if (b.rawRate === null) return -1;
  return b.rawRate - a.rawRate || a.label.localeCompare(b.label);
}

export function mapTopicBars(rows: AnalysisReport["topicStatistics"]): RateBarDatum[] {
  return rows
    .map((row) => ({
      ...toRateBarDatum(row.tag, row.solveRate),
      rawRate: row.solveRate,
      ratePercent: row.solveRate === null ? 0 : row.solveRate * 100,
      rateLabel: formatPercent(row.solveRate),
    }))
    .sort(compareRateBars);
}

export function mapDifficultyBars(rows: AnalysisReport["difficultyStatistics"]): RateBarDatum[] {
  return rows
    .map((row) => ({
      ...toRateBarDatum(row.label, row.solveRate),
      rawRate: row.solveRate,
      ratePercent: row.solveRate === null ? 0 : row.solveRate * 100,
      rateLabel: formatPercent(row.solveRate),
    }))
    .sort(compareRateBars);
}

export type RatingChartDatum = {
  contestId: number;
  contestName: string;
  date: string;
  timestamp: number;
  dateLabel: string;
  ratingBefore: number;
  ratingAfter: number;
  change: number;
};

export function mapRatingProgression(rows: AnalysisReport["ratingProgression"]): RatingChartDatum[] {
  return [...rows]
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date) || a.contestId - b.contestId)
    .map((row) => ({
      ...row,
      timestamp: Date.parse(row.date),
      dateLabel: new Date(row.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "2-digit",
        timeZone: "UTC",
      }),
    }));
}

export function buildRatingSummary(rows: RatingChartDatum[]) {
  if (rows.length === 0) return "No rated contests in this analysis window.";
  const first = rows[0];
  const last = rows[rows.length - 1];
  const peak = Math.max(...rows.map((row) => row.ratingAfter));
  const net = last.ratingAfter - first.ratingBefore;
  const sign = net > 0 ? "+" : "";
  return `${rows.length} rated contest${rows.length === 1 ? "" : "s"} from ${first.dateLabel} to ${last.dateLabel}. Peak rating ${peak}. Latest rating ${last.ratingAfter} (net ${sign}${net}).`;
}

export function buildRateSummary(scope: string, rows: RateBarDatum[]) {
  if (rows.length === 0) return `No ${scope} data in this analysis.`;
  const rated = rows.filter((row) => row.rawRate !== null);
  if (rated.length === 0) {
    return `${rows.length} ${scope}${rows.length === 1 ? "" : "s"} shown; solve rate is unavailable for all of them.`;
  }
  const highest = rated[0];
  const lowest = rated[rated.length - 1];
  if (rated.length === 1) {
    return `${rows.length} ${scope} shown. ${highest.label}: ${highest.rateLabel}.`;
  }
  return `${rows.length} ${scope}${rows.length === 1 ? "" : "s"} shown. Highest: ${highest.label} at ${highest.rateLabel}. Lowest: ${lowest.label} at ${lowest.rateLabel}.`;
}

export function formatNumber(value: number | null, options?: Intl.NumberFormatOptions) {
  if (value === null) return "—";
  return new Intl.NumberFormat("en", options).format(value);
}

export function formatRatio(value: number | null) {
  return formatPercent(value);
}

export function formatSigned(value: number | null) {
  if (value === null) return "—";
  return value > 0 ? `+${value}` : String(value);
}

export function formatPercentagePointDifference(value: number | null) {
  if (value === null) return "—";
  const points = value * 100;
  const sign = points > 0 ? "+" : "";
  return `${sign}${points.toFixed(1)} pp`;
}

export function formatContestDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
}
