import { describe, expect, it } from "vitest";
import type { Analysis, AnalysisReport } from "@/lib/api/contracts";
import type { RatingChartDatum } from "./helpers";
import {
  buildRateSummary,
  buildRatingSummary,
  formatContestDate,
  formatNumber,
  formatPercentagePointDifference,
  formatRatio,
  formatSigned,
  mapDifficultyBars,
  mapRatingProgression,
  mapTopicBars,
  resolveReportState,
  toRateBarDatum,
} from "./helpers";

const baseAnalysis: Analysis = {
  id: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
  codeforcesUsername: "tourist",
  status: "pending",
  startedAt: null,
  completedAt: null,
  createdAt: "2026-01-03T10:15:00.000Z",
  errorCode: null,
  fullContent: null,
};

const baseReport = {
  ratingProgression: [
    {
      contestId: 2,
      contestName: "Late Contest",
      date: "2026-02-01T10:00:00.000Z",
      ratingBefore: 1500,
      ratingAfter: 1520,
      change: 20,
    },
    {
      contestId: 1,
      contestName: "Early Contest",
      date: "2026-01-01T10:00:00.000Z",
      ratingBefore: 1400,
      ratingAfter: 1500,
      change: 100,
    },
  ],
  topicStatistics: [
    {
      tag: "graphs",
      submissionCount: 4,
      acceptedSubmissionCount: 2,
      uniqueProblemsAttempted: 2,
      uniqueProblemsSolved: 1,
      solveRate: 0.5,
    },
    {
      tag: "dp",
      submissionCount: 5,
      acceptedSubmissionCount: 4,
      uniqueProblemsAttempted: 4,
      uniqueProblemsSolved: 3,
      solveRate: 0.75,
    },
    {
      tag: "math",
      submissionCount: 0,
      acceptedSubmissionCount: 0,
      uniqueProblemsAttempted: 0,
      uniqueProblemsSolved: 0,
      solveRate: null,
    },
  ],
  difficultyStatistics: [
    {
      label: "800-999",
      minRating: 800,
      maxRatingExclusive: 1000,
      isUnrated: false,
      attemptedProblems: 2,
      solvedProblems: 1,
      solveRate: 0.5,
    },
    {
      label: "unrated",
      minRating: null,
      maxRatingExclusive: null,
      isUnrated: true,
      attemptedProblems: 1,
      solvedProblems: 0,
      solveRate: 0,
    },
  ],
} as unknown as Pick<
  AnalysisReport,
  "ratingProgression" | "topicStatistics" | "difficultyStatistics"
>;

describe("report state helper", () => {
  it("classifies loading, pending, processing, failed, cancelled, missing, and ready", () => {
    expect(resolveReportState(undefined).kind).toBe("loading");
    expect(resolveReportState(baseAnalysis)).toEqual({ kind: "in-progress", status: "pending" });
    expect(resolveReportState({ ...baseAnalysis, status: "processing" })).toEqual({
      kind: "in-progress",
      status: "processing",
    });
    expect(resolveReportState({ ...baseAnalysis, status: "failed", errorCode: "CF_ERROR" })).toEqual({
      kind: "terminated",
      status: "failed",
      errorCode: "CF_ERROR",
    });
    expect(resolveReportState({ ...baseAnalysis, status: "cancelled" })).toEqual({
      kind: "terminated",
      status: "cancelled",
      errorCode: null,
    });
    expect(resolveReportState({ ...baseAnalysis, status: "completed" })).toEqual({
      kind: "missing-content",
    });
    expect(
      resolveReportState({
        ...baseAnalysis,
        status: "completed",
        fullContent: {} as AnalysisReport,
      }),
    ).toEqual({ kind: "ready", report: {} });
  });
});

describe("rate bar mapping", () => {
  it("sorts descending with null rates last and keeps null display as em dash with 0 bar value", () => {
    const bars = mapTopicBars(baseReport.topicStatistics);
    expect(bars.map((bar) => bar.label)).toEqual(["dp", "graphs", "math"]);
    expect(bars[0]).toMatchObject({ ratePercent: 75, rateLabel: "75%", rawRate: 0.75 });
    expect(bars[2]).toMatchObject({ ratePercent: 0, rateLabel: "—", rawRate: null });
  });

  it("returns an empty array for empty input", () => {
    expect(mapTopicBars([])).toEqual([]);
    expect(mapDifficultyBars([])).toEqual([]);
    expect(buildRateSummary("topic", [])).toContain("No topic data");
  });

  it("maps difficulty bars and formats zero rates distinctly from null", () => {
    const bars = mapDifficultyBars(baseReport.difficultyStatistics);
    expect(bars.map((bar) => [bar.label, bar.rateLabel, bar.ratePercent])).toEqual([
      ["800-999", "50%", 50],
      ["unrated", "0%", 0],
    ]);
    expect(toRateBarDatum("x", null)).toMatchObject({ ratePercent: 0, rateLabel: "—" });
  });

  it("builds a summary with highest and lowest non-null groups", () => {
    const bars = mapTopicBars(baseReport.topicStatistics);
    expect(buildRateSummary("topic", bars)).toContain("Highest: dp at 75%");
    expect(buildRateSummary("topic", bars)).toContain("Lowest: graphs at 50%");
    expect(buildRateSummary("topic", [toRateBarDatum("math", null)])).toContain("unavailable");
  });

  it("breaks equal-rate ties alphabetically for both bar scopes", () => {
    const topics = mapTopicBars([
      { ...baseReport.topicStatistics[0], tag: "zeta", solveRate: 0.5 },
      { ...baseReport.topicStatistics[0], tag: "alpha", solveRate: 0.5 },
    ]);
    expect(topics.map((bar) => bar.label)).toEqual(["alpha", "zeta"]);

    const difficulties = mapDifficultyBars([
      { ...baseReport.difficultyStatistics[0], label: "1200-1399", solveRate: 0.25 },
      { ...baseReport.difficultyStatistics[0], label: "800-999", solveRate: 0.25 },
    ]);
    expect(difficulties.map((bar) => bar.label)).toEqual(["1200-1399", "800-999"]);
  });

  it("keeps the [0,1] clamp from toRateBarDatum", () => {
    expect(mapTopicBars([{ ...baseReport.topicStatistics[0], solveRate: 1.4 }])[0]).toMatchObject({
      rawRate: 1,
      ratePercent: 100,
      rateLabel: "100%",
    });
  });
});

describe("rating progression mapping", () => {
  it("sorts by date then contest id without mutating input", () => {
    const input = [...baseReport.ratingProgression];
    const mapped = mapRatingProgression(input);
    expect(mapped.map((point) => point.contestId)).toEqual([1, 2]);
    expect(input[0].contestId).toBe(2);
    expect(mapped[0]).toMatchObject({ ratingBefore: 1400, ratingAfter: 1500, change: 100 });
    expect(Number.isFinite(mapped[0].timestamp)).toBe(true);
  });

  it("uses contest id as a tie-breaker for equal dates", () => {
    const mapped = mapRatingProgression([
      { ...baseReport.ratingProgression[0], contestId: 9, date: "2026-01-01T10:00:00.000Z" },
      { ...baseReport.ratingProgression[1], contestId: 3, date: "2026-01-01T10:00:00.000Z" },
    ]);
    expect(mapped.map((point) => point.contestId)).toEqual([3, 9]);
  });

  it("handles empty progression and builds summaries from real values", () => {
    expect(mapRatingProgression([])).toEqual([]);
    expect(buildRatingSummary([])).toContain("No rated contests");
    const mapped = mapRatingProgression(baseReport.ratingProgression);
    const summary = buildRatingSummary(mapped);
    expect(summary).toContain("2 rated contests");
    expect(summary).toContain("Peak rating 1520");
    expect(summary).toContain("net +120");
  });

  it("reports negative and zero net rating changes without a plus sign", () => {
    const point = (
      contestId: number,
      ratingBefore: number,
      ratingAfter: number,
    ): RatingChartDatum => ({
      contestId,
      contestName: `Contest ${contestId}`,
      date: "2026-01-01T00:00:00.000Z",
      timestamp: Date.parse("2026-01-01T00:00:00.000Z"),
      dateLabel: "Jan 1, 26",
      ratingBefore,
      ratingAfter,
      change: ratingAfter - ratingBefore,
    });

    expect(buildRatingSummary([point(1, 1500, 1480), point(2, 1480, 1400)])).toContain("net -100");
    expect(buildRatingSummary([point(1, 1500, 1520), point(2, 1520, 1500)])).toContain("net 0");
  });
});

describe("formatting helpers", () => {
  it("formats signed percentage-point differences and nulls", () => {
    expect(formatPercentagePointDifference(0.15)).toBe("+15.0 pp");
    expect(formatPercentagePointDifference(-0.08)).toBe("-8.0 pp");
    expect(formatPercentagePointDifference(0.15, "نقطة مئوية")).toBe("+15.0 نقطة مئوية");
    expect(formatPercentagePointDifference(null, "نقطة مئوية")).toBe("—");
  });

  it("formats numbers, signed values, ratios, and nulls", () => {
    expect(formatNumber(1234.5)).toBe("1,234.5");
    expect(formatNumber(0.5, { maximumFractionDigits: 2 })).toBe("0.5");
    expect(formatNumber(null)).toBe("—");
    expect(formatSigned(5)).toBe("+5");
    expect(formatSigned(-5)).toBe("-5");
    expect(formatSigned(0)).toBe("0");
    expect(formatSigned(null)).toBe("—");
    expect(formatRatio(0.75)).toBe("75%");
    expect(formatRatio(0)).toBe("0%");
    expect(formatRatio(null)).toBe("—");
  });

  it("formats contest dates in UTC", () => {
    expect(formatContestDate("2026-01-01T10:00:00.000Z")).toBe("Jan 1, 2026");
  });
});
