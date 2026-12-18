import { describe, expect, it } from "vitest";
import { analysisReportSchema, analysisResponseSchema, analysisStatusSchema, recommendedProblemSchema } from "./contracts";

const report = {
  schemaVersion: "1.0.0" as const,
  metadata: {
    analysisId: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
    generatedAt: "2026-01-03T10:16:00.000Z",
    analysisWindow: { startAt: null, endAt: null },
    source: { provider: "codeforces" as const, handle: "tourist", submissionsFetched: 0, ratingChangesFetched: 0 },
    metricVersion: "1.0.0" as const,
    ai: { provider: "google-genai" as const, model: "gemini-2.5-flash", promptVersion: "1.1.0" as const },
  },
  analysisWindow: { startAt: null, endAt: null },
  profile: {
    handle: "tourist",
    rank: null,
    maxRank: null,
    rating: null,
    maxRating: null,
    contribution: null,
    friendOfCount: null,
    registrationTimeSeconds: null,
  },
  activityMetrics: {
    submissionCount: 0,
    acceptedSubmissionCount: 0,
    failedSubmissionCount: 0,
    unjudgedSubmissionCount: 0,
    nonAcceptedSubmissionCount: 0,
    uniqueProblemsAttempted: 0,
    uniqueProblemsSolved: 0,
    activeDays: 0,
    observedDays: 0,
    submissionAcceptanceRate: null,
    uniqueProblemSolveRate: null,
  },
  performanceMetrics: {
    averageAcceptedAttemptsPerSolvedProblem: null,
    medianAcceptedAttemptsPerSolvedProblem: null,
    averageSolveDurationSeconds: null,
    contestCount: 0,
  },
  topicStatistics: [],
  difficultyStatistics: [],
  consistencyMetrics: {
    activeDays: 0,
    observedDays: 0,
    longestActiveStreakDays: 0,
    activeDayRatio: null,
    averageSubmissionsPerActiveDay: null,
    medianDaysBetweenActiveDays: null,
  },
  languageStatistics: [],
  ratingProgression: [],
  strengths: [],
  weaknesses: [],
  interpretations: {
    performance: { summary: "No activity yet.", observations: [] },
    topics: { summary: "No topics yet.", insights: [] },
    difficulty: { summary: "No difficulty data yet.", insights: [] },
    consistency: { summary: "No consistency data yet.", observations: [] },
    recommendations: { items: [] },
  },
};

const topic = {
  tag: "dp",
  state: "improving" as const,
  solveRate: 0.5,
  attemptedProblems: 4,
  solvedProblems: 2,
  recentAcceptanceRate: 0.7,
  earlierAcceptanceRate: 0.3,
  recentSubmissionCount: 3,
  trendDelta: 0.4,
};

const problem = {
  contestId: 1920,
  problemIndex: "C",
  problemIdentity: "1920C",
  title: "Partitioning the Array",
  rating: 1600,
  tags: ["math"],
  reason: "Practice number theory.",
  url: "https://codeforces.com/problemset/problem/1920/C",
};

describe("analysis contracts", () => {
  it("accepts the documented empty-history report shape", () => {
    expect(analysisReportSchema.parse(report)).toEqual(report);
  });

  it("accepts an analysis envelope with a complete report", () => {
    const parsed = analysisResponseSchema.parse({
      analysis: {
        id: report.metadata.analysisId,
        codeforcesUsername: "tourist",
        status: "completed",
        startedAt: "2026-01-03T10:15:01.000Z",
        completedAt: "2026-01-03T10:16:00.000Z",
        createdAt: "2026-01-03T10:15:00.000Z",
        errorCode: null,
        fullContent: report,
      },
    });
    expect(parsed.analysis.fullContent?.metadata.source.handle).toBe("tourist");
  });

  it("rejects missing AI interpretation sections and invalid statuses", () => {
    const { interpretations, ...withoutInterpretations } = report;
    expect(interpretations).toBeDefined();
    expect(analysisReportSchema.safeParse(withoutInterpretations).success).toBe(false);
    expect(analysisStatusSchema.safeParse("unknown").success).toBe(false);
  });

  it("accepts optional topic strength and recommended problem fields", () => {
    const extended = { ...report, topicStrengthMap: [topic], recommendedProblems: [problem] };
    expect(analysisReportSchema.parse(extended)).toEqual(extended);
    expect(
      analysisReportSchema.safeParse({
        ...report,
        topicStrengthMap: [{ ...topic, state: "unknown" }],
      }).success,
    ).toBe(false);
  });

  it("validates topic strength bounds, tag, and optional recentSubmissionCount", () => {
    const parseTopic = (patch: Partial<Record<keyof typeof topic, unknown>>) =>
      analysisReportSchema.safeParse({ ...report, topicStrengthMap: [{ ...topic, ...patch }] }).success;
    expect(parseTopic({})).toBe(true);
    expect(parseTopic({ recentSubmissionCount: undefined })).toBe(true);
    expect(parseTopic({ recentSubmissionCount: -1 })).toBe(false);
    expect(parseTopic({ tag: "" })).toBe(false);
    expect(parseTopic({ trendDelta: 1 })).toBe(true);
    expect(parseTopic({ trendDelta: -1 })).toBe(true);
    expect(parseTopic({ trendDelta: null })).toBe(true);
    expect(parseTopic({ trendDelta: 1.01 })).toBe(false);
    expect(parseTopic({ trendDelta: -1.01 })).toBe(false);
  });

  it("rejects invalid Codeforces URLs and non-positive problem values", () => {
    expect(recommendedProblemSchema.safeParse(problem).success).toBe(true);
    for (const url of ["", "javascript:alert(1)", "http://codeforces.com/problemset/problem/1/A", "https://codeforces.com.evil.com/x", "https://example.com/x"]) {
      expect(recommendedProblemSchema.safeParse({ ...problem, url }).success).toBe(false);
    }
    expect(recommendedProblemSchema.safeParse({ ...problem, contestId: 0 }).success).toBe(false);
    expect(recommendedProblemSchema.safeParse({ ...problem, rating: 0 }).success).toBe(false);
    expect(recommendedProblemSchema.safeParse({ ...problem, rating: null }).success).toBe(true);
    expect(recommendedProblemSchema.safeParse({ ...problem, problemIndex: "" }).success).toBe(false);
    expect(recommendedProblemSchema.safeParse({ ...problem, tags: [""] }).success).toBe(false);
    expect(recommendedProblemSchema.safeParse({ ...problem, tags: Array.from({ length: 21 }, (_, i) => `t${i}`) }).success).toBe(false);
  });

  it("caps recommendedProblems at six entries", () => {
    const six = Array.from({ length: 6 }, (_, i) => ({ ...problem, problemIdentity: `1920${i}` }));
    expect(analysisReportSchema.safeParse({ ...report, recommendedProblems: six }).success).toBe(true);
    expect(analysisReportSchema.safeParse({ ...report, recommendedProblems: [...six, problem] }).success).toBe(false);
  });
});
