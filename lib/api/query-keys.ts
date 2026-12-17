export const queryKeys = {
  session: ["auth", "me"] as const,
  aiSettings: ["ai", "settings"] as const,
  analysisHistory: ["analyses", "history"] as const,
  analysis: (analysisId: string) => ["analyses", analysisId] as const,
  preferences: ["account", "preferences"] as const,
  sessions: ["account", "sessions"] as const,
  activity: (cursor?: string) => ["account", "activity", cursor ?? "first"] as const,
  googleAccounts: ["account", "google-accounts"] as const,
};
