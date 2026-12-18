import { describe, expect, it } from "vitest";
import { analysisReportSchema, analysisResponseSchema, analysisStatusSchema } from "./contracts";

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
    const extended = {
      ...report,
      topicStrengthMap: [
        {
          tag: "dp",
          state: "improving" as const,
          solveRate: 0.5,
          attemptedProblems: 4,
          solvedProblems: 2,
          recentAcceptanceRate: 0.7,
          earlierAcceptanceRate: 0.3,
          trendDelta: 0.4,
        },
      ],
      recommendedProblems: [
        {
          contestId: 1920,
          problemIndex: "C",
          problemIdentity: "1920C",
          title: "Partitioning the Array",
          rating: 1600,
          tags: ["math"],
          reason: "Practice number theory.",
          url: "https://codeforces.com/problemset/problem/1920/C",
        },
      ],
    };
    expect(analysisReportSchema.parse(extended)).toEqual(extended);
    expect(
      analysisReportSchema.safeParse({
        ...report,
        topicStrengthMap: [{ ...extended.topicStrengthMap[0], state: "unknown" }],
      }).success,
    ).toBe(false);
  });
});
