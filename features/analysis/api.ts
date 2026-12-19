import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import {
  analysisHistorySchema,
  analysisResponseSchema,
  analysisStatusResponseSchema,
  bulkDeleteAnalysesResponseSchema,
  cancelAnalysisResponseSchema,
  type Analysis,
  type AnalysisHistory,
  type AnalysisStatus,
  type AnalysisStatusView,
  type BulkDeleteAnalysesResponse,
} from "@/lib/api/contracts";

export interface AnalysisHistoryFilters {
  status?: AnalysisStatus;
  handle?: string;
}

export async function getAnalysisHistory(
  filters: AnalysisHistoryFilters = {},
  cursor?: string,
  signal?: AbortSignal,
): Promise<AnalysisHistory> {
  const params = new URLSearchParams({ limit: "20" });
  if (filters.status) params.set("status", filters.status);
  const handle = filters.handle?.trim();
  if (handle) params.set("handle", handle);
  if (cursor) params.set("cursor", cursor);
  return apiFetch(`/analyses?${params.toString()}`, analysisHistorySchema, { signal });
}

export async function getAnalysis(analysisId: string, signal?: AbortSignal): Promise<Analysis> {
  const response = await apiFetch(
    `/analyses/${encodeURIComponent(analysisId)}`,
    analysisResponseSchema,
    {
      signal,
    },
  );
  return response.analysis;
}

export async function getAnalysisStatus(
  analysisId: string,
  signal?: AbortSignal,
): Promise<AnalysisStatusView> {
  const response = await apiFetch(
    `/analyses/${encodeURIComponent(analysisId)}/status`,
    analysisStatusResponseSchema,
    { signal, csrf: false },
  );
  return response.analysis;
}

export function deleteAnalysis(analysisId: string): Promise<void> {
  return apiFetch(`/analyses/${encodeURIComponent(analysisId)}`, z.void(), { method: "DELETE" });
}

export function cancelAnalysis(analysisId: string) {
  return apiFetch(
    `/analyses/${encodeURIComponent(analysisId)}/cancel`,
    cancelAnalysisResponseSchema,
    { method: "POST" },
  );
}

export function bulkDeleteAnalyses(analysisIds: string[]): Promise<BulkDeleteAnalysesResponse> {
  return apiFetch("/analyses/bulk-delete", bulkDeleteAnalysesResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ analysisIds }),
  });
}
