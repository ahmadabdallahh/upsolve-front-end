export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function errorMessage(error: unknown, fallback = "Something went wrong. Try again.") {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function formattingLocale(locale?: string) {
  const resolved = locale ?? (typeof document !== "undefined" ? document.documentElement.lang : "en");
  return resolved === "ar" ? "ar-u-nu-latn" : "en";
}

export function formatDate(value: string | null, options?: Intl.DateTimeFormatOptions, locale?: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(formattingLocale(locale), options ?? {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatPercent(value: number | null) {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

export function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${(seconds / 3600).toFixed(1)}h`;
}
