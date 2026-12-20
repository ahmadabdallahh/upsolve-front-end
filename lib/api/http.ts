import {
  apiErrorFromResponse,
  apiUrl,
  EXPORT_REQUEST_TIMEOUT_MS,
  fetchWithTimeout,
} from "./client";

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

export type ExportFormat = "markdown" | "csv" | "pdf";
export type ScopedExportFormat = ExportFormat;

export const EXPORT_ACCEPT: Record<ExportFormat, string> = {
  markdown: "text/markdown",
  csv: "text/csv",
  pdf: "application/pdf",
};

export async function fetchBlob(
  path: string,
  accept: string,
  init: RequestInit = {},
  timeoutMs = EXPORT_REQUEST_TIMEOUT_MS,
): Promise<Blob> {
  const response = await fetchWithTimeout(
    apiUrl(path),
    {
      ...init,
      headers: { ...init.headers, Accept: accept },
      credentials: "include",
    },
    timeoutMs,
  );
  if (!response.ok) throw await apiErrorFromResponse(response);
  return response.blob();
}

export function fetchExport(
  path: string,
  format: ExportFormat,
  headers?: Record<string, string>,
): Promise<Blob> {
  return fetchBlob(`${path}?format=${format}`, EXPORT_ACCEPT[format], headers ? { headers } : {});
}

export function downloadBlob(blob: Blob, filename: string) {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Defer revocation so large downloads do not cancel while the browser starts reading the URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
