import { expect, test, type Page } from "@playwright/test";

const userId = "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac";
const analysisId = "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";

const user = {
  id: userId,
  username: "coder_17",
  email: "coder@example.com",
  role: "user",
  codeforcesHandle: "tourist",
  isVerified: true,
  createdAt: "2026-01-03T10:15:00.000Z",
  displayName: null,
  bio: null,
  links: {},
  avatarUrl: null,
  deactivatedAt: null,
  twoFactorEnabled: false,
  hasLocalPassword: true,
};

const preferences = {
  theme: "dark",
  language: "en",
  timezone: "UTC",
  dateFormat: "mdy",
  defaultLandingPage: "dashboard",
  tableDensity: "comfortable",
  defaultAnalysisStatus: "all",
  notifications: {
    securityAlerts: true,
    analysisEmails: true,
    weeklySummary: false,
    productUpdates: false,
    mentions: false,
  },
};

const report = {
  schemaVersion: "1.0.0",
  metadata: {
    analysisId,
    generatedAt: "2026-01-03T10:16:00.000Z",
    analysisWindow: { startAt: "2025-01-01T00:00:00.000Z", endAt: "2026-01-01T00:00:00.000Z" },
    source: {
      provider: "codeforces",
      handle: "tourist",
      submissionsFetched: 10,
      ratingChangesFetched: 2,
    },
    metricVersion: "1.0.0",
    ai: { provider: "google-genai", model: "gemini-2.5-flash", promptVersion: "1.1.0" },
  },
  analysisWindow: { startAt: "2025-01-01T00:00:00.000Z", endAt: "2026-01-01T00:00:00.000Z" },
  profile: {
    handle: "tourist",
    rank: "grandmaster",
    maxRank: "legendary grandmaster",
    rating: 1842,
    maxRating: 1966,
    contribution: 10,
    friendOfCount: 5,
    registrationTimeSeconds: 1200000000,
  },
  activityMetrics: {
    submissionCount: 10,
    acceptedSubmissionCount: 6,
    failedSubmissionCount: 4,
    unjudgedSubmissionCount: 0,
    nonAcceptedSubmissionCount: 4,
    uniqueProblemsAttempted: 10,
    uniqueProblemsSolved: 6,
    activeDays: 5,
    observedDays: 30,
    submissionAcceptanceRate: 0.6,
    uniqueProblemSolveRate: 0.6,
  },
  performanceMetrics: {
    averageAcceptedAttemptsPerSolvedProblem: 1.5,
    medianAcceptedAttemptsPerSolvedProblem: 1,
    averageSolveDurationSeconds: 600,
    contestCount: 2,
  },
  topicStatistics: [
    {
      tag: "dp",
      submissionCount: 5,
      acceptedSubmissionCount: 3,
      uniqueProblemsAttempted: 4,
      uniqueProblemsSolved: 3,
      solveRate: 0.75,
    },
  ],
  difficultyStatistics: [
    {
      label: "800-999",
      minRating: 800,
      maxRatingExclusive: 1000,
      isUnrated: false,
      attemptedProblems: 4,
      solvedProblems: 3,
      solveRate: 0.75,
    },
  ],
  consistencyMetrics: {
    activeDays: 5,
    observedDays: 30,
    longestActiveStreakDays: 3,
    activeDayRatio: 0.16,
    averageSubmissionsPerActiveDay: 2,
    medianDaysBetweenActiveDays: 2,
  },
  languageStatistics: [
    {
      language: "C++",
      submissionCount: 10,
      acceptedSubmissionCount: 6,
      uniqueProblemsSolved: 6,
      submissionAcceptanceRate: 0.6,
    },
  ],
  ratingProgression: [
    {
      contestId: 1,
      contestName: "Round 1",
      date: "2025-12-01T10:00:00.000Z",
      ratingBefore: 1700,
      ratingAfter: 1842,
      change: 142,
    },
  ],
  strengths: [
    {
      tag: "dp",
      classification: "relative_strength",
      evidence: {
        attemptedProblems: 4,
        topicSolveRate: 0.75,
        overallSolveRate: 0.6,
        differenceFromOverall: 0.15,
      },
    },
  ],
  weaknesses: [
    {
      tag: "graphs",
      classification: "growth_area",
      evidence: {
        attemptedProblems: 4,
        topicSolveRate: 0.25,
        overallSolveRate: 0.6,
        differenceFromOverall: -0.35,
      },
    },
  ],
  topicStrengthMap: [],
  recommendedProblems: [],
  interpretations: {
    performance: { summary: "Solid performance.", observations: [] },
    topics: { summary: "Topics need work.", insights: [] },
    difficulty: { summary: "Difficulty balanced.", insights: [] },
    consistency: { summary: "Consistency ok.", observations: [] },
    recommendations: {
      items: [
        {
          title: "Practice DP",
          action: "Solve 3 DP problems",
          rationale: "Low solve rate",
          priority: "high",
          evidenceMetricPaths: ["topic.dp.solveRate"],
        },
      ],
    },
  },
};

async function stubApi(page: Page) {
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/v1", "");
    const method = route.request().method();
    const json = (data: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
    if (path === "/auth/csrf") return json({ data: { csrfToken: "csrf-token" } });
    if (path === "/users/me" && method === "GET") return json({ data: { user, coachIds: [] } });
    if (path === "/users/me/preferences" && method === "GET")
      return json({ data: { preferences } });
    if (path === "/users/me/preferences" && method === "PATCH")
      return json({ data: { preferences } });
    if (path === "/auth/login" && method === "POST") return json({ data: { user } });
    if (path === "/auth/logout" && method === "POST")
      return route.fulfill({ status: 204, body: "" });
    if (path === "/ai/settings")
      return json({
        data: {
          catalog: {
            capabilities: ["fast", "reasoning", "coding"],
            tiers: ["free", "paid"],
            providers: [],
          },
          credentials: [],
          preference: null,
        },
      });
    if (path === "/users/username-available")
      return json({ data: { username: "coder_17", available: true } });
    if (path === "/analyses" && method === "GET")
      return json({
        data: {
          analyses: [
            {
              id: analysisId,
              codeforcesUsername: "tourist",
              status: "completed",
              selection: null,
              createdAt: "2026-01-03T10:15:00.000Z",
            },
          ],
          nextCursor: null,
        },
      });
    if (path === "/analyses" && method === "POST") {
      const frames = [
        `event: meta\ndata: {"analysisId":"${analysisId}","status":"processing","createdAt":"2026-01-03T10:15:00.000Z"}\n\n`,
        'event: progress\ndata: {"stage":"calculating_metrics","progress":30,"message":"Calculating metrics"}\n\n',
        'event: section\ndata: {"section":"recommendations","output":{"items":[{"title":"Practice DP"}]}}\n\n',
        `event: complete\ndata: {"analysisId":"${analysisId}","status":"completed","completedAt":"2026-01-03T10:16:00.000Z","reportUrl":"/api/v1/analyses/${analysisId}"}\n\n`,
      ];
      return route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: frames.join(""),
      });
    }
    if (path === `/analyses/${analysisId}`) {
      return json({
        data: {
          analysis: {
            id: analysisId,
            codeforcesUsername: "tourist",
            status: "completed",
            selection: null,
            startedAt: "2026-01-03T10:15:01.000Z",
            completedAt: "2026-01-03T10:16:00.000Z",
            createdAt: "2026-01-03T10:15:00.000Z",
            errorCode: null,
            fullContent: report,
          },
        },
      });
    }
    if (path === "/training/plan" && method === "GET") {
      return json({
        data: {
          plan: {
            id: "11111111-1111-4111-8111-111111111111",
            userId,
            analysisId,
            handle: "tourist",
            status: "active",
            weekStart: "2026-01-05",
            summary: "Focus on gaps.",
            createdAt: "2026-01-03T10:16:00.000Z",
            archivedAt: null,
            items: [
              {
                id: "22222222-2222-4222-8222-222222222222",
                planId: "11111111-1111-4111-8111-111111111111",
                problemIdentity: "1:A",
                contestId: 1,
                problemIndex: "A",
                title: "Training problem",
                rating: 1200,
                tags: ["dp"],
                reason: "Weak topic",
                status: "pending",
                completedAt: null,
                skippedAt: null,
                createdAt: "2026-01-03T10:16:00.000Z",
              },
            ],
          },
          stats: {
            totalItems: 1,
            doneItems: 0,
            skippedItems: 0,
            pendingItems: 1,
            completionRatio: 0,
            weeklyStreak: 0,
          },
          history: [],
        },
      });
    }
    if (path === "/training/plan/sync" && method === "POST") {
      return json({
        data: {
          plan: {
            id: "11111111-1111-4111-8111-111111111111",
            userId,
            analysisId,
            handle: "tourist",
            status: "active",
            weekStart: "2026-01-05",
            summary: "Focus on gaps.",
            createdAt: "2026-01-03T10:16:00.000Z",
            archivedAt: null,
            items: [],
          },
          stats: {
            totalItems: 0,
            doneItems: 0,
            skippedItems: 0,
            pendingItems: 0,
            completionRatio: 0,
            weeklyStreak: 0,
          },
          history: [],
        },
      });
    }
    return json({ data: {} });
  });
}

test("login, run analysis to report, and open training plan", async ({ page }) => {
  await stubApi(page);
  await page.goto("/login");
  await page.getByLabel("Username or email").fill("coder_17");
  await page.getByRole("textbox", { name: "Password" }).fill("correct horse battery");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.locator('input[name="codeforcesUsername"]').fill("tourist");
  await page.getByRole("button", { name: "Run analysis" }).click();
  await expect(
    page.getByText(/Stage: Calculating metrics|Analysis complete/).first(),
  ).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/reports/${analysisId}`));
  await expect(page.getByRole("heading", { name: "tourist" })).toBeVisible();

  await page.goto("/training");
  await expect(page.getByRole("heading", { name: "This week's problems" })).toBeVisible();
  await expect(page.getByText("Training problem")).toBeVisible();
});
