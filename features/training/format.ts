import { formatDate } from "@/lib/utils";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function formatWeekStart(value: string, locale?: string) {
  if (DATE_ONLY.test(value)) {
    return formatDate(`${value}T00:00:00.000Z`, { dateStyle: "medium", timeZone: "UTC" }, locale);
  }
  return formatDate(value, { dateStyle: "medium" }, locale);
}
