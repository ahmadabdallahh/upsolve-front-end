import { apiFetch } from "@/lib/api/client";
import {
  analysisCompareSchema,
  analysisHistorySchema,
  type AnalysisCompare,
  type AnalysisHistory,
} from "@/lib/api/contracts";

export function compareAnalyses(
  baseId: string,
  targetId: string,
  signal?: AbortSignal,
): Promise<AnalysisCompare> {
  const params = new URLSearchParams({ baseId, targetId });
  return apiFetch(`/analyses/compare?${params.toString()}`, analysisCompareSchema, {
    csrf: false,
    signal,
  });
}

export function getCompletedAnalyses(
  cursor?: string,
  signal?: AbortSignal,
): Promise<AnalysisHistory> {
  const params = new URLSearchParams({ status: "completed", limit: "50" });
  if (cursor) params.set("cursor", cursor);
  return apiFetch(`/analyses?${params.toString()}`, analysisHistorySchema, { csrf: false, signal });
}
