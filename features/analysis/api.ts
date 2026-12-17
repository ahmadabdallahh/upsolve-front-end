import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import {
  analysisHistorySchema,
  analysisResponseSchema,
  type Analysis,
  type AnalysisHistory,
} from "@/lib/api/contracts";

export async function getAnalysisHistory(cursor?: string): Promise<AnalysisHistory> {
  const params = new URLSearchParams({ limit: "20" });
  if (cursor) params.set("cursor", cursor);
  return apiFetch(`/analyses?${params.toString()}`, analysisHistorySchema);
}

export async function getAnalysis(analysisId: string): Promise<Analysis> {
  const response = await apiFetch(`/analyses/${encodeURIComponent(analysisId)}`, analysisResponseSchema);
  return response.analysis;
}

export function deleteAnalysis(analysisId: string): Promise<void> {
  return apiFetch(`/analyses/${encodeURIComponent(analysisId)}`, z.void(), { method: "DELETE" });
}
