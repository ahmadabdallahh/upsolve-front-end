import type { AdminAnalysesQuery, AdminAuditQuery, AdminUsersQuery } from "@/lib/api/contracts";

const sharedReports = ["shared", "report"] as const;

export const queryKeys = {
  sharedReports,
  sharedReport: (token: string) => [...sharedReports, token] as const,
  session: ["auth", "me"] as const,
  aiSettings: ["ai", "settings"] as const,
  aiUsage: ["ai", "usage"] as const,
  analysisHistory: ["analyses", "history"] as const,
  analysisCompareOptions: ["analyses", "compare", "options"] as const,
  analysisCompare: (baseId: string, targetId: string) =>
    ["analyses", "compare", baseId, targetId] as const,
  analysis: (analysisId: string) => ["analyses", analysisId] as const,
  preferences: ["account", "preferences"] as const,
  sessions: ["account", "sessions"] as const,
  activity: (cursor?: string) => ["account", "activity", cursor ?? "first"] as const,
  googleAccounts: ["account", "google-accounts"] as const,
  myCoaches: ["users", "me", "coaches"] as const,
  adminUsers: (filters: AdminUsersQuery & { options?: boolean }) =>
    ["admin", "users", filters] as const,
  adminUser: (userId: string) => ["admin", "users", userId] as const,
  adminCoachLinks: (coachId: string, cursor?: string) =>
    ["admin", "coaches", coachId, "students", cursor ?? "first"] as const,
  adminAnalyses: (filters: AdminAnalysesQuery) => ["admin", "analyses", filters] as const,
  adminAnalysis: (analysisId: string) => ["admin", "analyses", analysisId] as const,
  adminAuditEvents: (filters: AdminAuditQuery) => ["admin", "audit-events", filters] as const,
  coachStudents: ["coach", "students"] as const,
  coachStudent: (studentId: string) => ["coach", "students", studentId] as const,
  coachStudentAnalyses: (studentId: string) =>
    ["coach", "students", studentId, "analyses"] as const,
  coachStudentAnalysis: (studentId: string, analysisId: string) =>
    ["coach", "students", studentId, "analyses", analysisId] as const,
  coachContests: (handle: string | null | undefined) =>
    ["contests", "coach", handle ?? ""] as const,
  contests: (handle: string | null | undefined) => ["contests", "list", handle ?? ""] as const,
  icpcContests: ["icpc", "contests"] as const,
  contest: (contestId: string, handle: string | null | undefined) =>
    ["contests", "detail", contestId, handle ?? ""] as const,
  trainingPlan: ["training", "plan"] as const,
};
