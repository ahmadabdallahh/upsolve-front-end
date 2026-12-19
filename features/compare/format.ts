import type { AnalysisSelection, CompareScalar, CompareSummary } from "@/lib/api/contracts";
import { formatDuration, formatPercent, formattingLocale } from "@/lib/utils";

type Translate = (key: string, values?: Record<string, string | number>) => string;

const METRIC_LABEL_KEYS: Record<string, string> = {
  submissionCount: "submissionCount",
  acceptedSubmissionCount: "acceptedSubmissionCount",
  failedSubmissionCount: "failedSubmissionCount",
  unjudgedSubmissionCount: "unjudgedSubmissionCount",
  nonAcceptedSubmissionCount: "nonAcceptedSubmissionCount",
  uniqueProblemsAttempted: "uniqueProblemsAttempted",
  uniqueProblemsSolved: "uniqueProblemsSolved",
  activeDays: "activeDays",
  observedDays: "observedDays",
  submissionAcceptanceRate: "submissionAcceptanceRate",
  uniqueProblemSolveRate: "uniqueProblemSolveRate",
  averageAcceptedAttemptsPerSolvedProblem: "averageAcceptedAttemptsPerSolvedProblem",
  medianAcceptedAttemptsPerSolvedProblem: "medianAcceptedAttemptsPerSolvedProblem",
  averageSolveDurationSeconds: "averageSolveDurationSeconds",
  contestCount: "contestCount",
  longestActiveStreakDays: "longestActiveStreakDays",
  activeDayRatio: "activeDayRatio",
  averageSubmissionsPerActiveDay: "averageSubmissionsPerActiveDay",
  medianDaysBetweenActiveDays: "medianDaysBetweenActiveDays",
};

export function metricLabel(key: string, t: Translate) {
  const mapped = METRIC_LABEL_KEYS[key];
  if (mapped) return t(`metrics.${mapped}`);
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (letter) => letter.toUpperCase());
}

function isRateKey(key: string) {
  return key.endsWith("Rate") || key.endsWith("Ratio");
}

export function formatMetricValue(key: string, value: number | null, locale?: string) {
  if (value === null) return "—";
  if (isRateKey(key)) return formatPercent(value);
  if (key.endsWith("DurationSeconds")) return formatDuration(value);
  return new Intl.NumberFormat(formattingLocale(locale), { maximumFractionDigits: 2 }).format(
    value,
  );
}

export function formatMetricDelta(key: string, scalar: CompareScalar) {
  if (scalar.delta === null) return "—";
  const sign = scalar.delta > 0 ? "+" : "";
  if (isRateKey(key)) {
    const unit = formattingLocale() === "ar-u-nu-latn" ? "نقطة" : "pp";
    return `${sign}${(scalar.delta * 100).toFixed(1)} ${unit}`;
  }
  if (key.endsWith("DurationSeconds")) return `${sign}${formatDuration(Math.abs(scalar.delta))}`;
  const rounded = new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(
    Math.abs(scalar.delta),
  );
  return `${sign}${rounded}`;
}

export function directionSymbol(direction: CompareScalar["direction"]) {
  switch (direction) {
    case "up":
      return "↑";
    case "down":
      return "↓";
    case "same":
      return "→";
    default:
      return "·";
  }
}

export function selectionLabel(selection: AnalysisSelection | null | undefined, t: Translate) {
  if (!selection) return t("scope.full");
  if ("dateRange" in selection) {
    return t("scope.dateRange", { from: selection.dateRange.from, to: selection.dateRange.to });
  }
  const ids = selection.contestIds;
  if (ids.length <= 3) return t("scope.contests", { ids: ids.join(", ") });
  return t("scope.contestsMore", { count: ids.length, first: ids.slice(0, 3).join(", ") });
}

export function summaryDate(summary: CompareSummary, locale?: string) {
  return new Date(summary.createdAt).toLocaleString(formattingLocale(locale), {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function collectionStatusTone(status: "added" | "removed" | "changed" | "unchanged") {
  switch (status) {
    case "added":
      return "border-[var(--ok)] text-[var(--ok)]";
    case "removed":
      return "border-[var(--danger)] text-[var(--danger)]";
    case "changed":
      return "border-[var(--accent)] text-[var(--accent)]";
    default:
      return "border-[var(--line-2)] text-[var(--muted)]";
  }
}
