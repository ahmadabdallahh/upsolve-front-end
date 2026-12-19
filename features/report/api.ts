import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import { fetchExport } from "@/lib/api/http";
import { analysisResponseSchema, type Analysis } from "@/lib/api/contracts";

export type ReportExportFormat = "markdown" | "csv" | "pdf";

export const analysisShareSchema = z.object({
  analysisId: z.string().uuid(),
  token: z.string().min(1),
});

export const analysisShareResponseSchema = z.object({ share: analysisShareSchema });

export type AnalysisShare = z.infer<typeof analysisShareSchema>;

export function fetchAnalysisExport(analysisId: string, format: ReportExportFormat): Promise<Blob> {
  return fetchExport(`/analyses/${encodeURIComponent(analysisId)}/export`, format);
}

export async function createAnalysisShare(analysisId: string): Promise<AnalysisShare> {
  const { share } = await apiFetch(
    `/analyses/${encodeURIComponent(analysisId)}/share`,
    analysisShareResponseSchema,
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
