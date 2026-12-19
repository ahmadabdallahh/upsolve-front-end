import type { Analysis, AnalysisReport } from "@/lib/api/contracts";
import { formatPercent, formattingLocale } from "@/lib/utils";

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
  return rows.map((row) => toRateBarDatum(row.tag, row.solveRate)).sort(compareRateBars);
}

export function mapDifficultyBars(rows: AnalysisReport["difficultyStatistics"]): RateBarDatum[] {
  return rows.map((row) => toRateBarDatum(row.label, row.solveRate)).sort(compareRateBars);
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

const MAX_CHART_POINTS = 200;

export function downsample<T>(rows: T[], maxPoints = MAX_CHART_POINTS): T[] {
  if (rows.length <= maxPoints) return rows;
  const step = (rows.length - 1) / (maxPoints - 1);
  const result: T[] = [];
  for (let index = 0; index < maxPoints; index += 1) {
    result.push(rows[Math.round(index * step)]);
  }
  return result;
}

export function mapRatingProgression(
  rows: AnalysisReport["ratingProgression"],
  locale?: string,
): RatingChartDatum[] {
  const sorted = [...rows].sort(
    (a, b) => Date.parse(a.date) - Date.parse(b.date) || a.contestId - b.contestId,
  );
  return downsample(sorted).map((row) => ({
    ...row,
    timestamp: Date.parse(row.date),
    dateLabel: new Date(row.date).toLocaleDateString(formattingLocale(locale), {
      month: "short",
      day: "numeric",
      year: "2-digit",
      timeZone: "UTC",
    }),
  }));
}

export function formatNumber(
  value: number | null,
  options?: Intl.NumberFormatOptions,
  locale?: string,
) {
  if (value === null) return "—";
  return new Intl.NumberFormat(formattingLocale(locale), options).format(value);
}

export function formatSigned(value: number | null) {
  if (value === null) return "—";
  return value > 0 ? `+${value}` : String(value);
}

export function formatPercentagePointDifference(value: number | null, unit?: string) {
  if (value === null) return "—";
  const resolvedUnit = unit ?? (formattingLocale() === "ar-u-nu-latn" ? "نقطة" : "pp");
  const points = value * 100;
  const sign = points > 0 ? "+" : "";
  return `${sign}${points.toFixed(1)} ${resolvedUnit}`;
}
