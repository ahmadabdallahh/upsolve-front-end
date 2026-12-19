import { apiFetch } from "@/lib/api/client";
import {
  analysisCompareSchema,
  analysisHistorySchema,
  type AnalysisCompare,
  type AnalysisHistory,
} from "@/lib/api/contracts";

export function compareAnalyses(baseId: string, targetId: string): Promise<AnalysisCompare> {
  const params = new URLSearchParams({ baseId, targetId });
  return apiFetch(`/analyses/compare?${params.toString()}`, analysisCompareSchema, { csrf: false });
}

export function getCompletedAnalyses(): Promise<AnalysisHistory> {
  return apiFetch("/analyses?status=completed&limit=50", analysisHistorySchema, { csrf: false });
}
