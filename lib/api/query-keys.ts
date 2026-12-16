export const queryKeys = {
  session: ["auth", "me"] as const,
  aiSettings: ["ai", "settings"] as const,
  analysisHistory: ["analyses", "history"] as const,
  analysis: (analysisId: string) => ["analyses", analysisId] as const,
};
