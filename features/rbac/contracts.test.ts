import { describe, expect, it } from "vitest";
import {
  analysisStatusResponseSchema,
  analysisVisualizationsSchema,
  auditEventsResponseSchema,
  contestsResponseSchema,
  publicProfileSchema,
} from "@/lib/api/contracts";

const analysisId = "c4721c7d-5b90-4743-8db9-7ab3dfd95754";
const userId = "0f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";

describe("rbac contracts", () => {
  it("accepts coach public profiles and strips extra secret fields", () => {
    const parsed = publicProfileSchema.parse({
      id: userId,
      username: "coach_1",
      email: "hidden@example.com",
      role: "coach",
      isVerified: true,
      createdAt: "2026-01-02T10:15:00.000Z",
      links: {},
    });
    expect(parsed.username).toBe("coach_1");
    expect("email" in parsed).toBe(false);
  });

  it("accepts status, visualization, and audit envelopes", () => {
    expect(analysisStatusResponseSchema.safeParse({
      analysis: {
        id: analysisId,
        codeforcesUsername: "tourist",
        status: "processing",
        errorCode: null,
        startedAt: null,
        completedAt: null,
        createdAt: "2026-01-03T10:15:00.000Z",
      },
    }).success).toBe(true);
    expect(analysisVisualizationsSchema.safeParse({
      analysisId,
      ratingProgression: [],
      topicSolveRates: [],
      difficultySolveRates: [],
    }).success).toBe(true);
    expect(auditEventsResponseSchema.safeParse({
      events: [{
        id: "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
        actorUserId: userId,
        targetUserId: null,
        action: "role_changed",
        metadata: { fromRole: "user", toRole: "coach" },
        ip: null,
        userAgent: null,
        createdAt: "2026-01-03T10:15:00.000Z",
      }],
      nextCursor: null,
    }).success).toBe(true);
  });

  it("accepts contest summaries and pagination cursors", () => {
    const parsed = contestsResponseSchema.parse({
      handle: "tourist",
      contests: [{
        contestId: 1900,
        contestName: "Round 900",
        date: "2023-09-28T15:35:00.000Z",
        ratingBefore: 3500,
        ratingAfter: 3490,
        ratingChange: -10,
        rank: 12,
        windowSource: "contest_metadata",
        attemptedProblems: 3,
        solvedProblems: 2,
        upsolvedProblems: 1,
        stillUnsolvedProblems: 0,
        missedOpportunityCount: 1,
        highPriorityMissedCount: 0,
        mediumPriorityMissedCount: 1,
        submissionCount: 6,
        failedSubmissionCount: 4,
      }],
      nextCursor: "next",
    });
    expect(parsed.contests[0]?.ratingChange).toBe(-10);
  });
});
