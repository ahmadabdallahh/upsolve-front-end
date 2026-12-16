export const queryKeys = {
  session: ["auth", "me"] as const,
  analysisHistory: ["analyses", "history"] as const,
  analysis: (analysisId: string) => ["analyses", analysisId] as const,
  analysisStatus: (analysisId: string) => ["analyses", analysisId, "status"] as const,
};
