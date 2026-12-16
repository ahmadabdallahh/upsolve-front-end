import { z } from "zod";

const nullableRatio = z.number().finite().min(0).max(1).nullable();
const count = z.number().int().nonnegative();

export const userSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  email: z.string().email(),
  codeforcesHandle: z.string().nullable().optional(),
  isVerified: z.boolean(),
  createdAt: z.string(),
});

export const authResponseSchema = z.object({ user: userSchema });
export const messageResponseSchema = z.object({ message: z.string() });
export const csrfResponseSchema = z.object({ csrfToken: z.string().min(1) });

export const analysisStatusSchema = z.enum([
  "pending",
  "processing",
  "completed",
  "failed",
  "cancelled",
]);

export const analysisHistoryItemSchema = z.object({
  id: z.string().uuid(),
  codeforcesUsername: z.string(),
  status: analysisStatusSchema,
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
});

export const analysisHistorySchema = z.object({
  analyses: z.array(analysisHistoryItemSchema),
  nextCursor: z.string().nullable(),
});

const observationSchema = z.object({
  metricPath: z.string(),
  observation: z.string(),
});

const insightClassificationSchema = z.enum([
  "strength",
  "growth_area",
  "mixed",
  "insufficient_data",
]);

export const analysisReportSchema = z.object({
  schemaVersion: z.literal("1.0.0"),
  metadata: z.object({
    analysisId: z.string().uuid(),
    generatedAt: z.string(),
    analysisWindow: z.object({
      startAt: z.string().nullable(),
      endAt: z.string().nullable(),
    }),
    source: z.object({
      provider: z.literal("codeforces"),
      handle: z.string(),
      submissionsFetched: count,
      ratingChangesFetched: count,
    }),
    metricVersion: z.literal("1.0.0"),
    ai: z.object({
      provider: z.literal("google-genai"),
      model: z.string(),
      promptVersion: z.literal("1.0.0"),
    }),
  }),
  analysisWindow: z.object({
    startAt: z.string().nullable(),
    endAt: z.string().nullable(),
  }),
  profile: z.object({
    handle: z.string(),
    rank: z.string().nullable(),
    maxRank: z.string().nullable(),
    rating: z.number().finite().nullable(),
    maxRating: z.number().finite().nullable(),
    contribution: z.number().finite().nullable(),
    friendOfCount: count.nullable(),
    registrationTimeSeconds: count.nullable(),
  }),
  activityMetrics: z.object({
    submissionCount: count,
    acceptedSubmissionCount: count,
    failedSubmissionCount: count,
    unjudgedSubmissionCount: count,
    nonAcceptedSubmissionCount: count,
    uniqueProblemsAttempted: count,
    uniqueProblemsSolved: count,
    activeDays: count,
    observedDays: count,
    submissionAcceptanceRate: nullableRatio,
    uniqueProblemSolveRate: nullableRatio,
  }),
  performanceMetrics: z.object({
    averageAcceptedAttemptsPerSolvedProblem: z.number().finite().nullable(),
    medianAcceptedAttemptsPerSolvedProblem: z.number().finite().nullable(),
    averageSolveDurationSeconds: z.number().finite().nullable(),
    contestCount: count,
  }),
  topicStatistics: z.array(z.object({
    tag: z.string(),
    submissionCount: count,
    acceptedSubmissionCount: count,
    uniqueProblemsAttempted: count,
    uniqueProblemsSolved: count,
    solveRate: nullableRatio,
  })),
  difficultyStatistics: z.array(z.object({
    label: z.string(),
    minRating: count.nullable(),
    maxRatingExclusive: count.nullable(),
    isUnrated: z.boolean(),
    attemptedProblems: count,
    solvedProblems: count,
    solveRate: nullableRatio,
  })),
  consistencyMetrics: z.object({
    activeDays: count,
    observedDays: count,
    longestActiveStreakDays: count,
    activeDayRatio: nullableRatio,
    averageSubmissionsPerActiveDay: z.number().finite().nullable(),
    medianDaysBetweenActiveDays: z.number().finite().nullable(),
  }),
  languageStatistics: z.array(z.object({
    language: z.string(),
    submissionCount: count,
    acceptedSubmissionCount: count,
    uniqueProblemsSolved: count,
    submissionAcceptanceRate: nullableRatio,
  })),
  ratingProgression: z.array(z.object({
    contestId: count,
    contestName: z.string(),
    date: z.string(),
    ratingBefore: count,
    ratingAfter: count,
    change: z.number().int(),
  })),
  strengths: z.array(z.object({
    tag: z.string(),
    classification: z.literal("relative_strength"),
    evidence: z.object({
      attemptedProblems: count,
      topicSolveRate: z.number().finite().min(0).max(1),
      overallSolveRate: nullableRatio,
      differenceFromOverall: z.number().finite().nullable(),
    }),
  })),
  weaknesses: z.array(z.object({
    tag: z.string(),
    classification: z.literal("growth_area"),
    evidence: z.object({
      attemptedProblems: count,
      topicSolveRate: z.number().finite().min(0).max(1),
      overallSolveRate: nullableRatio,
      differenceFromOverall: z.number().finite().nullable(),
    }),
  })),
  interpretations: z.object({
    performance: z.object({
      summary: z.string(),
      observations: z.array(observationSchema),
    }),
    topics: z.object({
      summary: z.string(),
      insights: z.array(z.object({
        tag: z.string(),
        classification: insightClassificationSchema,
        explanation: z.string(),
      })),
    }),
    difficulty: z.object({
      summary: z.string(),
      insights: z.array(z.object({
        bucket: z.string(),
        classification: insightClassificationSchema,
        explanation: z.string(),
      })),
    }),
    consistency: z.object({
      summary: z.string(),
      observations: z.array(observationSchema),
    }),
    recommendations: z.object({
      items: z.array(z.object({
        title: z.string(),
        action: z.string(),
        rationale: z.string(),
        priority: z.enum(["low", "medium", "high"]),
        evidenceMetricPaths: z.array(z.string()),
      })),
    }),
  }),
});

export const analysisSchema = analysisHistoryItemSchema.extend({
  errorCode: z.string().nullable(),
  fullContent: analysisReportSchema.nullable(),
});

export const analysisResponseSchema = z.object({ analysis: analysisSchema });
export const analysisStatusResponseSchema = z.object({
  analysis: analysisHistoryItemSchema.extend({ errorCode: z.string().nullable() }),
});

export type User = z.infer<typeof userSchema>;
export type AnalysisStatus = z.infer<typeof analysisStatusSchema>;
export type AnalysisHistoryItem = z.infer<typeof analysisHistoryItemSchema>;
export type AnalysisHistory = z.infer<typeof analysisHistorySchema>;
export type AnalysisReport = z.infer<typeof analysisReportSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type AnalysisStatusView = z.infer<typeof analysisStatusResponseSchema>["analysis"];
