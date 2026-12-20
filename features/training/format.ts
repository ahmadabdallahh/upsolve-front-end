import { formatDate } from "@/lib/utils";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function formatWeekStart(value: string, locale?: string) {
  if (DATE_ONLY.test(value)) {
    return formatDate(`${value}T00:00:00.000Z`, { dateStyle: "medium", timeZone: "UTC" }, locale);
  }
  return formatDate(value, { dateStyle: "medium" }, locale);
}

export function weekStartUtc(date: Date = new Date()): string {
  const day = date.getUTCDay();
  const offset = (day + 6) % 7;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - offset))
    .toISOString()
    .slice(0, 10);
}

export function isPlanWeekEnded(weekStart: string, now: Date = new Date()): boolean {
  return weekStart.slice(0, 10) < weekStartUtc(now);
}
