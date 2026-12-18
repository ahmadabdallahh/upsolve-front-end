import { z } from "zod";
import { apiErrorFromResponse, apiFetch, apiUrl } from "@/lib/api/client";
import { analysisResponseSchema, type Analysis } from "@/lib/api/contracts";

export type ReportExportFormat = "markdown" | "csv" | "pdf";

const EXPORT_ACCEPT: Record<ReportExportFormat, string> = {
  markdown: "text/markdown",
  csv: "text/csv",
  pdf: "application/pdf",
};

export const analysisShareSchema = z.object({
  analysisId: z.string().uuid(),
  token: z.string().min(1),
  path: z.string(),
});

export const analysisShareResponseSchema = z.object({ share: analysisShareSchema });

export type AnalysisShare = z.infer<typeof analysisShareSchema>;

export async function fetchAnalysisExport(
  analysisId: string,
  format: ReportExportFormat,
): Promise<Blob> {
  const response = await fetch(
    apiUrl(`/analyses/${encodeURIComponent(analysisId)}/export?format=${format}`),
    {
      headers: { Accept: EXPORT_ACCEPT[format] },
      credentials: "include",
    },
  );
  if (!response.ok) throw await apiErrorFromResponse(response);
  return response.blob();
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
  return apiFetch(
    `/analyses/${encodeURIComponent(analysisId)}/share`,
    z.void(),
    { method: "DELETE" },
  );
}

export async function getSharedAnalysis(token: string): Promise<Analysis> {
  const response = await apiFetch(
    `/shared/${encodeURIComponent(token)}`,
    analysisResponseSchema,
    { csrf: false },
  );
  return response.analysis;
}
