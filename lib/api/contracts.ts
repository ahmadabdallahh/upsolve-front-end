import { z } from "zod";

const nullableRatio = z.number().finite().min(0).max(1).nullable();
const count = z.number().int().nonnegative();

export const profileLinksSchema = z.record(z.string(), z.string().nullable());

// Unknown roles degrade to least-privilege "user" instead of failing the whole response.
export const roleSchema = z.enum(["user", "admin", "coach"]).catch("user");

export const userSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  email: z.string().email(),
  role: roleSchema.default("user"),
  codeforcesHandle: z.string().nullable().optional(),
  isVerified: z.boolean(),
  createdAt: z.string(),
  displayName: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  links: profileLinksSchema.optional(),
  avatarUrl: z.string().nullable().optional(),
  deactivatedAt: z.string().nullable().optional(),
  twoFactorEnabled: z.boolean().optional().default(false),
  hasLocalPassword: z.boolean().optional(),
});

export const publicProfileSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  role: roleSchema,
  codeforcesHandle: z.string().nullable().optional(),
  isVerified: z.boolean(),
  createdAt: z.string(),
  displayName: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  links: profileLinksSchema.optional(),
  avatarUrl: z.string().nullable().optional(),
});

export const authResponseSchema = z.object({ user: userSchema });
export const twoFactorRequiredSchema = z.object({
  twoFactorRequired: z.literal(true),
  email: z.string().email(),
  challengeToken: z.string().min(1),
});
export const loginResponseSchema = z.union([authResponseSchema, twoFactorRequiredSchema]);
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export const meResponseSchema = z.object({
  user: userSchema,
});
export const coachesResponseSchema = z.object({ coaches: z.array(publicProfileSchema) });
export const messageResponseSchema = z.object({ message: z.string() });
export const csrfResponseSchema = z.object({ csrfToken: z.string().min(1) });

export const aiProviderIdSchema = z.enum(["gemini", "xai", "deepseek", "opencode", "custom"]);
export const aiReportProviderSchema = z.enum([
  "google-genai",
  "xai",
  "deepseek",
  "opencode",
  "custom",
  "deterministic",
]);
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

export const aiQuotaDetailsSchema = z.object({
  limit: z.number().int().nonnegative(),
  used: z.number().int().nonnegative(),
  remaining: z.number().int().nonnegative(),
  resetAt: z.string(),
  byokEndpoint: z.string(),
});

export const aiUsageSchema = z.object({
  day: z.string(),
  limit: z.number().int().nonnegative(),
  used: z.number().int().nonnegative(),
  remaining: z.number().int().nonnegative(),
  resetAt: z.string(),
  appliesTo: z.literal("server_gemini"),
  byokBypassesQuota: z.literal(true),
  byokEndpoint: z.string(),
});

export const analysisShareSchema = z.object({
  analysisId: z.string().uuid(),
  token: z.string().min(1),
  path: z.string(),
  createdAt: z.string(),
  expiresAt: z.string().nullable().optional(),
});

export const analysisShareResponseSchema = z.object({
  share: analysisShareSchema.nullable(),
});

export const unsubscribePreferencesSchema = z.object({
  weeklySummary: z.boolean(),
});

export const analysisStatusSchema = z.enum([
  "pending",
  "processing",
  "completed",
  "failed",
  "cancelled",
]);

const CALENDAR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRealCalendarDate(value: string) {
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

const calendarDateSchema = z
  .string()
  .regex(CALENDAR_DATE_PATTERN, "Must use YYYY-MM-DD.")
  .refine(isRealCalendarDate, "Must be a real UTC calendar date.");

export const analysisSelectionSchema = z.union([
  z
    .strictObject({
      contestIds: z
        .array(z.number().int().positive().max(Number.MAX_SAFE_INTEGER))
        .min(1)
        .max(100)
        .refine((ids) => new Set(ids).size === ids.length, "contestIds must be unique."),
    })
    .transform(({ contestIds }) => ({
      contestIds: [...contestIds].sort((left, right) => left - right),
    })),
  z.strictObject({
    dateRange: z
      .strictObject({
        from: calendarDateSchema,
        to: calendarDateSchema,
      })
      .refine((range) => range.from <= range.to, {
        message: "from must be before or equal to to.",
        path: ["to"],
      }),
  }),
]);

export const analysisHistoryItemSchema = z.object({
  id: z.string().uuid(),
  codeforcesUsername: z.string(),
  status: analysisStatusSchema,
  selection: analysisSelectionSchema.nullable().optional(),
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

export const topicStrengthStateSchema = z.enum(["strong", "improving", "weak"]);
export const topicStrengthSchema = z.object({
  tag: z.string().min(1),
  state: topicStrengthStateSchema,
  solveRate: nullableRatio,
  attemptedProblems: count,
  solvedProblems: count,
  recentAcceptanceRate: nullableRatio,
  earlierAcceptanceRate: nullableRatio,
  recentSubmissionCount: count.optional(),
  trendDelta: z.number().finite().min(-1).max(1).nullable(),
});

const positiveInt = z.number().int().positive();
const codeforcesProblemUrlSchema = z
  .string()
  .url()
  .refine((url) => url.startsWith("https://codeforces.com/"), "Must be a Codeforces HTTPS URL");

export const recommendedProblemSchema = z.object({
  contestId: positiveInt,
  problemIndex: z.string().min(1),
  problemIdentity: z.string().min(1),
  title: z.string().min(1),
  rating: positiveInt.nullable(),
  tags: z.array(z.string().min(1)).max(20),
  reason: z.string().min(1),
  url: codeforcesProblemUrlSchema,
});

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
  topicStatistics: z.array(
    z.object({
      tag: z.string(),
      submissionCount: count,
      acceptedSubmissionCount: count,
      uniqueProblemsAttempted: count,
      uniqueProblemsSolved: count,
      solveRate: nullableRatio,
    }),
  ),
  difficultyStatistics: z.array(
    z.object({
      label: z.string(),
      minRating: count.nullable(),
      maxRatingExclusive: count.nullable(),
      isUnrated: z.boolean(),
      attemptedProblems: count,
      solvedProblems: count,
      solveRate: nullableRatio,
    }),
  ),
  consistencyMetrics: z.object({
    activeDays: count,
    observedDays: count,
    longestActiveStreakDays: count,
    activeDayRatio: nullableRatio,
    averageSubmissionsPerActiveDay: z.number().finite().nullable(),
    medianDaysBetweenActiveDays: z.number().finite().nullable(),
  }),
  languageStatistics: z.array(
    z.object({
      language: z.string(),
      submissionCount: count,
      acceptedSubmissionCount: count,
      uniqueProblemsSolved: count,
      submissionAcceptanceRate: nullableRatio,
    }),
  ),
  ratingProgression: z.array(
    z.object({
      contestId: count,
      contestName: z.string(),
      date: z.string(),
      ratingBefore: count,
      ratingAfter: count,
      change: z.number().int(),
    }),
  ),
  strengths: z.array(
    z.object({
      tag: z.string(),
      classification: z.literal("relative_strength"),
      evidence: z.object({
        attemptedProblems: count,
        topicSolveRate: z.number().finite().min(0).max(1),
        overallSolveRate: nullableRatio,
        differenceFromOverall: z.number().finite().nullable(),
      }),
    }),
  ),
  weaknesses: z.array(
    z.object({
      tag: z.string(),
      classification: z.literal("growth_area"),
      evidence: z.object({
        attemptedProblems: count,
        topicSolveRate: z.number().finite().min(0).max(1),
        overallSolveRate: nullableRatio,
        differenceFromOverall: z.number().finite().nullable(),
      }),
    }),
  ),
  topicStrengthMap: z.array(topicStrengthSchema).optional(),
  recommendedProblems: z.array(recommendedProblemSchema).max(6).optional(),
  interpretations: z.object({
    performance: z.object({
      summary: z.string(),
      observations: z.array(observationSchema),
    }),
    topics: z.object({
      summary: z.string(),
      insights: z.array(
        z.object({
          tag: z.string(),
          classification: insightClassificationSchema,
          explanation: z.string(),
        }),
      ),
    }),
    difficulty: z.object({
      summary: z.string(),
      insights: z.array(
        z.object({
          bucket: z.string(),
          classification: insightClassificationSchema,
          explanation: z.string(),
        }),
      ),
    }),
    consistency: z.object({
      summary: z.string(),
      observations: z.array(observationSchema),
    }),
    recommendations: z.object({
      items: z.array(
        z.object({
          title: z.string(),
          action: z.string(),
          rationale: z.string(),
          priority: z.enum(["low", "medium", "high"]),
          evidenceMetricPaths: z.array(z.string()),
        }),
      ),
    }),
  }),
});

export const analysisSchema = analysisHistoryItemSchema.extend({
  errorCode: z.string().nullable(),
  fullContent: analysisReportSchema.nullable(),
});

export const analysisResponseSchema = z.object({ analysis: analysisSchema });

export const cancelAnalysisResponseSchema = z.object({
  analysisId: z.string().uuid(),
  status: z.literal("cancelled"),
});

export const bulkDeleteAnalysesResponseSchema = z.object({
  deletedIds: z.array(z.string().uuid()),
});

export const compareDirectionSchema = z.enum(["up", "down", "same", "unknown"]);
export const compareCollectionStatusSchema = z.enum(["added", "removed", "changed", "unchanged"]);

export const compareScalarSchema = z.object({
  base: z.number().finite().nullable(),
  target: z.number().finite().nullable(),
  delta: z.number().finite().nullable(),
  direction: compareDirectionSchema,
});

export const compareScalarGroupSchema = z.record(z.string(), compareScalarSchema);

export const compareTopicStatisticSchema = z.object({
  tag: z.string(),
  submissionCount: count,
  acceptedSubmissionCount: count,
  uniqueProblemsAttempted: count,
  uniqueProblemsSolved: count,
  solveRate: nullableRatio,
});

export const compareDifficultyStatisticSchema = z.object({
  label: z.string(),
  minRating: count.nullable(),
  maxRatingExclusive: count.nullable(),
  isUnrated: z.boolean(),
  attemptedProblems: count,
  solvedProblems: count,
  solveRate: nullableRatio,
});

export const compareLanguageStatisticSchema = z.object({
  language: z.string(),
  submissionCount: count,
  acceptedSubmissionCount: count,
  uniqueProblemsSolved: count,
  submissionAcceptanceRate: nullableRatio,
});

export const compareRatingPointSchema = z.object({
  contestId: count,
  contestName: z.string(),
  date: z.string(),
  ratingBefore: count,
  ratingAfter: count,
  change: z.number().int(),
});

function compareCollectionSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    key: z.string(),
    base: item.nullable(),
    target: item.nullable(),
    status: compareCollectionStatusSchema,
  });
}

export const compareSummarySchema = z.object({
  analysisId: z.string().uuid(),
  codeforcesUsername: z.string(),
  createdAt: z.string(),
  selection: analysisSelectionSchema.nullable(),
  schemaVersion: z.string(),
  metricVersion: z.string(),
});

export const analysisCompareSchema = z.object({
  base: compareSummarySchema,
  target: compareSummarySchema,
  scalar: z.object({
    activityMetrics: compareScalarGroupSchema,
    performanceMetrics: compareScalarGroupSchema,
    consistencyMetrics: compareScalarGroupSchema,
  }),
  collections: z.object({
    topicStatistics: z.array(compareCollectionSchema(compareTopicStatisticSchema)),
    difficultyStatistics: z.array(compareCollectionSchema(compareDifficultyStatisticSchema)),
    languageStatistics: z.array(compareCollectionSchema(compareLanguageStatisticSchema)),
    ratingProgression: z.array(compareCollectionSchema(compareRatingPointSchema)),
  }),
});

export const adminUserSchema = userSchema;
export const adminUserDetailSchema = adminUserSchema.extend({
  coachLinks: z.object({
    students: z.array(adminUserSchema),
    coaches: z.array(adminUserSchema),
  }),
});
export const adminUsersResponseSchema = z.object({
  users: z.array(adminUserSchema),
  nextCursor: z.string().nullable(),
});
export const adminUserResponseSchema = z.object({ user: adminUserSchema });
export const adminUserDetailResponseSchema = z.object({ user: adminUserDetailSchema });
export const revokeUserSessionsResponseSchema = z.object({
  userId: z.string().uuid(),
  revokedSessions: z.number().int().nonnegative(),
});
export const coachStudentLinkSchema = z.object({
  coachId: z.string().uuid(),
  studentId: z.string().uuid(),
  createdBy: z.string().uuid().nullable(),
  createdAt: z.string(),
});
export const adminCoachLinkStudentsResponseSchema = z.object({
  coachId: z.string().uuid(),
  students: z.array(
    z.object({
      student: adminUserSchema,
      eligible: z.boolean(),
      createdAt: z.string(),
      createdBy: z.string().uuid().nullable(),
    }),
  ),
  nextCursor: z.string().nullable(),
});
export const coachLinkResponseSchema = z.object({ link: coachStudentLinkSchema });

export const adminAnalysisSummarySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  owner: z.object({
    id: z.string().uuid(),
    username: z.string(),
    email: z.string().email(),
  }),
  codeforcesUsername: z.string(),
  status: analysisStatusSchema,
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
});
export const adminAnalysesResponseSchema = z.object({
  analyses: z.array(adminAnalysisSummarySchema),
  nextCursor: z.string().nullable(),
});
export const adminAnalysisSchema = analysisSchema.extend({ userId: z.string().uuid() });
export const adminAnalysisResponseSchema = z.object({ analysis: adminAnalysisSchema });

export const analysisStatusViewSchema = z.object({
  id: z.string().uuid(),
  codeforcesUsername: z.string(),
  status: analysisStatusSchema,
  errorCode: z.string().nullable(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
});
export const analysisStatusResponseSchema = z.object({ analysis: analysisStatusViewSchema });

export const auditActionSchema = z.enum([
  "admin_bootstrapped",
  "role_changed",
  "user_deactivated",
  "user_reactivated",
  "user_sessions_revoked",
  "coach_link_assigned",
  "coach_link_unassigned",
  "privileged_data_read",
  "privileged_data_exported",
]);
export const auditEventSchema = z.object({
  id: z.string().uuid(),
  actorUserId: z.string().uuid().nullable(),
  targetUserId: z.string().uuid().nullable(),
  action: auditActionSchema,
  metadata: z.record(z.string(), z.unknown()),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  createdAt: z.string(),
});
export const auditEventsResponseSchema = z.object({
  events: z.array(auditEventSchema),
  nextCursor: z.string().nullable(),
});

export const coachStudentsResponseSchema = z.object({
  students: z.array(publicProfileSchema),
  nextCursor: z.string().nullable(),
});
export const coachStudentResponseSchema = z.object({ student: publicProfileSchema });
export const coachStudentAnalysesResponseSchema = z.object({
  analyses: z.array(analysisHistoryItemSchema),
  nextCursor: z.string().nullable(),
});
export const coachStudentAnalysisResponseSchema = z.object({ analysis: analysisSchema });

export const contestWindowSourceSchema = z.enum(["contest_metadata", "rating_update_cutoff"]);
export const contestProblemStatusSchema = z.enum(["solved_in_contest", "upsolved", "unsolved"]);
export const missedOpportunityPrioritySchema = z.enum(["high", "medium"]);

export const contestSummarySchema = z.object({
  contestId: count,
  contestName: z.string(),
  date: z.string(),
  ratingBefore: z.number().int(),
  ratingAfter: z.number().int(),
  ratingChange: z.number().int(),
  rank: z.number().int().nullable(),
  windowSource: contestWindowSourceSchema,
  attemptedProblems: count,
  solvedProblems: count,
  upsolvedProblems: count,
  stillUnsolvedProblems: count,
  missedOpportunityCount: count,
  highPriorityMissedCount: count,
  mediumPriorityMissedCount: count,
  submissionCount: count,
  failedSubmissionCount: count,
});
export const contestsResponseSchema = z.object({
  handle: z.string(),
  contests: z.array(contestSummarySchema),
  nextCursor: z.string().nullable(),
});

export const icpcContestSchema = z.object({
  contestId: positiveInt,
  name: z.string().min(1),
  phase: z.string().min(1),
  startTimeSeconds: z.number().int().nonnegative().nullable().optional(),
  durationSeconds: z.number().int().nonnegative().nullable().optional(),
  url: z
    .string()
    .url()
    .refine((value) => {
      try {
        return ["http:", "https:"].includes(new URL(value).protocol);
      } catch {
        return false;
      }
    }, "Contest URL must use http(s)."),
});
export const icpcContestsResponseSchema = z.object({
  contests: z.array(icpcContestSchema),
});

export const contestProblemSchema = z.object({
  problemIdentity: z.string(),
  problemIndex: z.string(),
  rating: z.number().int().nullable(),
  tags: z.array(z.string()),
  status: contestProblemStatusSchema,
  attemptedInContest: z.boolean(),
  solvedInContest: z.boolean(),
  missedOpportunity: z.boolean(),
  priority: missedOpportunityPrioritySchema.nullable(),
  wrongAttempts: count,
  verdictCounts: z.object({
    accepted: count,
    failed: count,
    unjudged: count,
  }),
  firstAttemptAt: z.string(),
  lastAttemptAt: z.string(),
  firstAcceptedAt: z.string().nullable(),
  solveDurationSeconds: z.number().finite().nonnegative().nullable(),
});

export const contestMissedOpportunitySchema = z.object({
  problemIdentity: z.string(),
  problemIndex: z.string(),
  rating: z.number().int().nullable(),
  tags: z.array(z.string()),
  priority: missedOpportunityPrioritySchema,
  wrongAttempts: count,
  firstAttemptAt: z.string(),
  lastAttemptAt: z.string(),
  upsolved: z.boolean(),
  firstAcceptedAt: z.string().nullable(),
});

export const contestDetailSchema = z.object({
  contestId: count,
  contestName: z.string(),
  date: z.string(),
  ratingBefore: z.number().int(),
  ratingAfter: z.number().int(),
  ratingChange: z.number().int(),
  rank: z.number().int().nullable(),
  startAt: z.string().nullable(),
  durationSeconds: z.number().int().nonnegative().nullable(),
  windowSource: contestWindowSourceSchema,
  summary: z.object({
    attemptedProblems: count,
    solvedProblems: count,
    missedOpportunityCount: count,
    highPriorityMissedCount: count,
    mediumPriorityMissedCount: count,
    upsolvedProblems: count,
    stillUnsolvedProblems: count,
    submissionCount: count,
    failedSubmissionCount: count,
    acceptanceRate: nullableRatio,
    solveRate: nullableRatio,
    averageSolveDurationSeconds: z.number().finite().nonnegative().nullable(),
    medianSolveDurationSeconds: z.number().finite().nonnegative().nullable(),
  }),
  problems: z.array(contestProblemSchema),
  missedOpportunities: z.array(contestMissedOpportunitySchema),
});
export const contestDetailResponseSchema = z.object({
  handle: z.string(),
  contest: contestDetailSchema,
});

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
export const reactivateCompletedResponseSchema = z.object({
  user: userSchema,
  message: z.string(),
});
export const reactivateChallengeResponseSchema = z.object({
  twoFactorRequired: z.literal(true),
  email: z.string(),
  challengeToken: z.string(),
});
export const reactivateResponseSchema = z.union([
  reactivateCompletedResponseSchema,
  reactivateChallengeResponseSchema,
]);

export const trainingPlanItemStatusSchema = z.enum(["pending", "done", "skipped"]);
export const trainingItemOriginSchema = z.enum([
  "missed_contest",
  "attempted_unsolved",
  "weak_tag",
]);
export const trainingPlanStatusSchema = z.enum(["active", "archived"]);

export const trainingPlanItemSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  problemIdentity: z.string(),
  contestId: positiveInt,
  problemIndex: z.string(),
  title: z.string(),
  rating: z.number().int().nullable(),
  tags: z.array(z.string()),
  reason: z.string(),
  origin: trainingItemOriginSchema.default("weak_tag"),
  status: trainingPlanItemStatusSchema,
  completedAt: z.string().nullable(),
  skippedAt: z.string().nullable(),
  createdAt: z.string(),
});

export const trainingPlanSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  analysisId: z.string().uuid().nullable(),
  handle: z.string(),
  status: trainingPlanStatusSchema,
  weekStart: z.string(),
  summary: z.string(),
  createdAt: z.string(),
  lastSyncedAt: z.string().nullable().optional(),
  archivedAt: z.string().nullable(),
  items: z.array(trainingPlanItemSchema),
});

export const trainingHistoryEntrySchema = z.object({
  id: z.string().uuid(),
  weekStart: z.string(),
  createdAt: z.string(),
  archivedAt: z.string().nullable(),
  totalItems: count,
  doneItems: count,
});

export const trainingStatsSchema = z.object({
  totalItems: count,
  doneItems: count,
  skippedItems: count,
  pendingItems: count,
  completionRatio: z.number().finite().min(0).max(1),
  weeklyStreak: count,
});

export const trainingPlanResultSchema = z.object({
  plan: trainingPlanSchema.nullable(),
  stats: trainingStatsSchema,
  history: z.array(trainingHistoryEntrySchema),
});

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
export type AiUsage = z.infer<typeof aiUsageSchema>;
export type AiQuotaDetails = z.infer<typeof aiQuotaDetailsSchema>;
export type AnalysisShare = z.infer<typeof analysisShareSchema>;
export type UnsubscribePreferences = z.infer<typeof unsubscribePreferencesSchema>;
export type AnalysisStatus = z.infer<typeof analysisStatusSchema>;
export type AnalysisHistoryItem = z.infer<typeof analysisHistoryItemSchema>;
export type AnalysisHistory = z.infer<typeof analysisHistorySchema>;
export type AnalysisReport = z.infer<typeof analysisReportSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type AnalysisSelection = z.infer<typeof analysisSelectionSchema>;
export type BulkDeleteAnalysesResponse = z.infer<typeof bulkDeleteAnalysesResponseSchema>;
export type CompareDirection = z.infer<typeof compareDirectionSchema>;
export type CompareCollectionStatus = z.infer<typeof compareCollectionStatusSchema>;
export type CompareScalar = z.infer<typeof compareScalarSchema>;
export type CompareScalarGroup = z.infer<typeof compareScalarGroupSchema>;
export type CompareSummary = z.infer<typeof compareSummarySchema>;
export type CompareTopicStatistic = z.infer<typeof compareTopicStatisticSchema>;
export type CompareDifficultyStatistic = z.infer<typeof compareDifficultyStatisticSchema>;
export type CompareLanguageStatistic = z.infer<typeof compareLanguageStatisticSchema>;
export type CompareRatingPoint = z.infer<typeof compareRatingPointSchema>;
export type AnalysisCompare = z.infer<typeof analysisCompareSchema>;
export type UserRole = z.infer<typeof roleSchema>;
export type PublicProfile = z.infer<typeof publicProfileSchema>;
export type AdminUser = z.infer<typeof adminUserSchema>;
export type AdminUserDetail = z.infer<typeof adminUserDetailSchema>;
export type AdminAnalysisSummary = z.infer<typeof adminAnalysisSummarySchema>;
export type AdminAnalysis = z.infer<typeof adminAnalysisSchema>;
export type AnalysisStatusView = z.infer<typeof analysisStatusViewSchema>;
export type AuditAction = z.infer<typeof auditActionSchema>;
export type AuditEvent = z.infer<typeof auditEventSchema>;
export type CoachStudentLink = z.infer<typeof coachStudentLinkSchema>;
export type CoachLinkStudent = z.infer<
  typeof adminCoachLinkStudentsResponseSchema
>["students"][number];
export type ContestSummary = z.infer<typeof contestSummarySchema>;
export type IcpcContest = z.infer<typeof icpcContestSchema>;
export type ContestWindowSource = z.infer<typeof contestWindowSourceSchema>;
export type ContestProblemStatus = z.infer<typeof contestProblemStatusSchema>;
export type MissedOpportunityPriority = z.infer<typeof missedOpportunityPrioritySchema>;
export type ContestProblem = z.infer<typeof contestProblemSchema>;
export type ContestMissedOpportunity = z.infer<typeof contestMissedOpportunitySchema>;
export type ContestDetail = z.infer<typeof contestDetailSchema>;
export type TrainingPlanItemStatus = z.infer<typeof trainingPlanItemStatusSchema>;
export type TrainingItemOrigin = z.infer<typeof trainingItemOriginSchema>;
export type TrainingPlanStatus = z.infer<typeof trainingPlanStatusSchema>;
export type TrainingPlanItem = z.infer<typeof trainingPlanItemSchema>;
export type TrainingPlan = z.infer<typeof trainingPlanSchema>;
export type TrainingHistoryEntry = z.infer<typeof trainingHistoryEntrySchema>;
export type TrainingStats = z.infer<typeof trainingStatsSchema>;
export type TrainingPlanResult = z.infer<typeof trainingPlanResultSchema>;

export interface AdminUsersQuery {
  query?: string;
  role?: UserRole | "";
  status?: "active" | "deactivated" | "";
  limit?: number;
  cursor?: string;
}

export interface AdminAnalysesQuery {
  userId?: string;
  status?: AnalysisStatus | "";
  limit?: number;
  cursor?: string;
}

export interface AdminAuditQuery {
  actorUserId?: string;
  targetUserId?: string;
  action?: AuditAction | "";
  limit?: number;
  cursor?: string;
}
