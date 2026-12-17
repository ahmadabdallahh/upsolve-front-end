import { z } from "zod";

const nullableRatio = z.number().finite().min(0).max(1).nullable();
const count = z.number().int().nonnegative();

export const profileLinksSchema = z.record(z.string(), z.string().nullable());

export const userSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  email: z.string().email(),
  codeforcesHandle: z.string().nullable().optional(),
  isVerified: z.boolean(),
  createdAt: z.string(),
  displayName: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  links: profileLinksSchema.optional(),
  avatarUrl: z.string().nullable().optional(),
  deactivatedAt: z.string().nullable().optional(),
});

export const authResponseSchema = z.object({ user: userSchema });
export const messageResponseSchema = z.object({ message: z.string() });
export const csrfResponseSchema = z.object({ csrfToken: z.string().min(1) });

export const aiProviderIdSchema = z.enum(["gemini", "xai", "deepseek", "opencode", "custom"]);
export const aiReportProviderSchema = z.enum(["google-genai", "xai", "deepseek", "opencode", "custom"]);
export const aiModelTierSchema = z.enum(["free", "paid"]);
export const aiModelCapabilitySchema = z.enum(["fast", "reasoning", "coding"]);

export const customAiModelSchema = z.object({
  id: z.string(),
  label: z.string().optional(),
  tier: aiModelTierSchema.optional(),
  capabilities: z.array(aiModelCapabilitySchema).optional(),
});

export const aiCatalogModelSchema = z.object({
  id: z.string(),
  label: z.string(),
  tier: aiModelTierSchema,
  capabilities: z.array(aiModelCapabilitySchema),
});

export const aiCatalogProviderSchema = z.object({
  id: aiProviderIdSchema,
  label: z.string(),
  kind: z.enum(["gemini", "openai-compatible"]),
  baseUrl: z.string().nullable(),
  models: z.array(aiCatalogModelSchema),
});

export const aiCatalogSchema = z.object({
  capabilities: z.array(aiModelCapabilitySchema),
  tiers: z.array(aiModelTierSchema),
  providers: z.array(aiCatalogProviderSchema),
});

export const aiCredentialSchema = z.object({
  provider: aiProviderIdSchema,
  keyLast4: z.string(),
  status: z.enum(["valid", "invalid"]),
  lastValidatedAt: z.string().nullable(),
  baseUrl: z.string().nullable(),
  customName: z.string().nullable(),
  customModels: z.array(customAiModelSchema),
});

export const aiPreferenceSchema = z.object({
  provider: aiProviderIdSchema,
  model: z.string(),
});

export const aiSettingsSchema = z.object({
  catalog: aiCatalogSchema,
  credentials: z.array(aiCredentialSchema),
  preference: aiPreferenceSchema.nullable(),
});

export const aiDeleteKeyResponseSchema = z.object({ provider: aiProviderIdSchema });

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
      provider: aiReportProviderSchema,
      model: z.string(),
      promptVersion: z.literal("1.1.0"),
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

export const usernameAvailabilitySchema = z.object({
  username: z.string(),
  available: z.boolean(),
});

export const preferenceSchema = z.object({
  theme: z.enum(["system", "light", "dark"]),
  language: z.enum(["en", "ar"]),
  timezone: z.string(),
  dateFormat: z.enum(["mdy", "dmy", "ymd"]),
  defaultLandingPage: z.enum(["dashboard", "settings"]),
  tableDensity: z.enum(["compact", "comfortable"]),
  defaultAnalysisStatus: z.enum(["all", "completed", "failed", "cancelled"]),
  notifications: z.object({
    securityAlerts: z.boolean(),
    analysisEmails: z.boolean(),
    weeklySummary: z.boolean(),
    productUpdates: z.boolean(),
    mentions: z.boolean(),
  }),
});

export const preferencesResponseSchema = z.object({ preferences: preferenceSchema });

export const sessionSchema = z.object({
  id: z.string(),
  current: z.boolean(),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  createdAt: z.string(),
  lastSeenAt: z.string(),
});

export const sessionsResponseSchema = z.object({ sessions: z.array(sessionSchema) });
export const revokedResponseSchema = z.object({ revoked: z.number().int().nonnegative() });

export const activityEventSchema = z.object({
  id: z.string(),
  event: z.string(),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  createdAt: z.string(),
});

export const activityResponseSchema = z.object({
  events: z.array(activityEventSchema),
  nextCursor: z.string().nullable(),
});

export const googleAccountSchema = z.object({
  provider: z.literal("google"),
  linkedAt: z.string(),
});

export const googleAccountsResponseSchema = z.object({ accounts: z.array(googleAccountSchema) });
export const reactivateResponseSchema = z.object({ user: userSchema, message: z.string() });

export type User = z.infer<typeof userSchema>;
export type ProfileLinks = z.infer<typeof profileLinksSchema>;
export type Preferences = z.infer<typeof preferenceSchema>;
export type UserSession = z.infer<typeof sessionSchema>;
export type ActivityEvent = z.infer<typeof activityEventSchema>;
export type GoogleAccount = z.infer<typeof googleAccountSchema>;
export type AiProviderId = z.infer<typeof aiProviderIdSchema>;
export type AiReportProvider = z.infer<typeof aiReportProviderSchema>;
export type AiModelTier = z.infer<typeof aiModelTierSchema>;
export type AiModelCapability = z.infer<typeof aiModelCapabilitySchema>;
export type CustomAiModel = z.infer<typeof customAiModelSchema>;
export type AiCatalogModel = z.infer<typeof aiCatalogModelSchema>;
export type AiCatalogProvider = z.infer<typeof aiCatalogProviderSchema>;
export type AiCatalog = z.infer<typeof aiCatalogSchema>;
export type AiCredential = z.infer<typeof aiCredentialSchema>;
export type AiPreference = z.infer<typeof aiPreferenceSchema>;
export type AiSettings = z.infer<typeof aiSettingsSchema>;
export type AnalysisStatus = z.infer<typeof analysisStatusSchema>;
export type AnalysisHistoryItem = z.infer<typeof analysisHistoryItemSchema>;
export type AnalysisHistory = z.infer<typeof analysisHistorySchema>;
export type AnalysisReport = z.infer<typeof analysisReportSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
