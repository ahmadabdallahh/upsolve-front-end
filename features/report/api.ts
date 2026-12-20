import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import { fetchExport } from "@/lib/api/http";
import {
  analysisResponseSchema,
  analysisShareResponseSchema,
  analysisShareSchema,
  type Analysis,
  type AnalysisShare,
} from "@/lib/api/contracts";

export type ReportExportFormat = "markdown" | "csv" | "pdf";
export { analysisShareResponseSchema, analysisShareSchema };
export type { AnalysisShare };

export function getAnalysisShare(analysisId: string): Promise<{ share: AnalysisShare | null }> {
  return apiFetch(
    `/analyses/${encodeURIComponent(analysisId)}/share`,
    analysisShareResponseSchema,
    { csrf: false },
  );
}

export function fetchAnalysisExport(analysisId: string, format: ReportExportFormat): Promise<Blob> {
  return fetchExport(`/analyses/${encodeURIComponent(analysisId)}/export`, format);
}

export async function createAnalysisShare(analysisId: string): Promise<AnalysisShare> {
  const { share } = await apiFetch(
    `/analyses/${encodeURIComponent(analysisId)}/share`,
    z.object({ share: analysisShareSchema }),
    { method: "POST" },
  );
  return share;
}

export function revokeAnalysisShare(analysisId: string): Promise<void> {
  return apiFetch(`/analyses/${encodeURIComponent(analysisId)}/share`, z.void(), {
    method: "DELETE",
  });
}

export async function getSharedAnalysis(token: string, signal?: AbortSignal): Promise<Analysis> {
  const response = await apiFetch(`/shared/${encodeURIComponent(token)}`, analysisResponseSchema, {
    csrf: false,
    signal,
  });
  return response.analysis;
}
