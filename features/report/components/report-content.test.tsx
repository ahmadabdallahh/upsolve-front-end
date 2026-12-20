import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { Analysis, AnalysisReport } from "@/lib/api/contracts";
import { ReportContent } from "./report-content";
import { ReportHeader } from "./report-header";
import en from "@/messages/en.json";

const analysis: Analysis = {
  id: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
  codeforcesUsername: "tourist",
  status: "completed",
  startedAt: "2026-01-03T10:15:01.000Z",
  completedAt: "2026-01-03T10:16:00.000Z",
  createdAt: "2026-01-03T10:15:00.000Z",
  errorCode: null,
  fullContent: null,
};

const report: AnalysisReport = {
  schemaVersion: "1.0.0",
  metadata: {
    analysisId: analysis.id,
    generatedAt: "2026-01-03T10:16:00.000Z",
    analysisWindow: { startAt: null, endAt: null },
    source: {
      provider: "codeforces",
      handle: "tourist",
      submissionsFetched: 0,
      ratingChangesFetched: 0,
    },
    metricVersion: "1.0.0",
    ai: { provider: "google-genai", model: "gemini-2.5-flash", promptVersion: "1.1.0" },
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
  topicStrengthMap: [
    {
      tag: "dp",
      state: "strong",
      solveRate: 0.8,
      attemptedProblems: 10,
      solvedProblems: 8,
      recentAcceptanceRate: 0.9,
      earlierAcceptanceRate: 0.5,
      recentSubmissionCount: 5,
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
  interpretations: {
    performance: { summary: "No activity.", observations: [] },
    topics: { summary: "No topics.", insights: [] },
    difficulty: { summary: "No difficulty data.", insights: [] },
    consistency: { summary: "No consistency data.", observations: [] },
    recommendations: { items: [] },
  },
};

describe("ReportContent insights integration", () => {
  afterEach(cleanup);

  it("renders topic strength and recommended problems in a completed owner report", () => {
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <ReportContent analysis={analysis} report={report} />
      </I18nProvider>,
    );
    expect(screen.getByRole("heading", { name: "Topic strength map" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Problems to solve next" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Topic strength map" })).toHaveAttribute(
      "id",
      "topic-strength",
    );
    expect(screen.getByRole("region", { name: "Problems to solve next" })).toHaveAttribute(
      "id",
      "recommended-problems",
    );
    expect(screen.getByRole("listitem", { name: "dp — Strong" })).toBeInTheDocument();
    expect(
      screen.getByRole("article", { name: "Recommendation 1: Partitioning the Array" }),
    ).toBeInTheDocument();
  });
});

describe("ReportHeader rank labels", () => {
  afterEach(cleanup);

  it("translates Codeforces rank names from the Report.ranks namespace", () => {
    const rankedReport: AnalysisReport = {
      ...report,
      profile: {
        ...report.profile,
        rank: "legendary grandmaster",
        maxRank: "legendary grandmaster",
      },
    };
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <ReportHeader analysis={analysis} report={rankedReport} />
      </I18nProvider>,
    );
    expect(screen.getAllByText("Legendary Grandmaster")).toHaveLength(2);
    expect(document.body).not.toHaveTextContent(/Report\.header\.ranks/i);
  });
});
