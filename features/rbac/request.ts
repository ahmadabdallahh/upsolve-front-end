import { apiErrorFromResponse, apiUrl } from "@/lib/api/client";

export function queryString(params: Record<string, string | number | undefined | null>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}

export const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export type ScopedExportFormat = "markdown" | "csv" | "pdf";

const EXPORT_ACCEPT: Record<ScopedExportFormat, string> = {
  markdown: "text/markdown",
  csv: "text/csv",
  pdf: "application/pdf",
};

export async function fetchExport(path: string, format: ScopedExportFormat): Promise<Blob> {
  const response = await fetch(apiUrl(`${path}?format=${format}`), {
    headers: { Accept: EXPORT_ACCEPT[format] },
    credentials: "include",
  });
  if (!response.ok) throw await apiErrorFromResponse(response);
  return response.blob();
}
