import type { AnalysisStatus, UserRole } from "@/lib/api/contracts";

export function roleHome(role?: UserRole) {
  if (role === "admin") return "/admin";
  if (role === "coach") return "/coach";
  return "/dashboard";
}

export function roleLabelKey(role: UserRole) {
  if (role === "admin") return "roleAdmin" as const;
  if (role === "coach") return "roleCoach" as const;
  return "roleUser" as const;
}

export const ANALYSIS_STATUS_BADGE: Record<AnalysisStatus, string> = {
  pending: "border-[var(--line-2)] text-[var(--text-2)]",
  processing: "border-[var(--accent)] text-[var(--accent)]",
  completed: "border-[var(--ok)] text-[var(--ok)]",
  failed: "border-[var(--danger)] text-[var(--danger)]",
  cancelled: "border-[var(--warn)] text-[var(--warn)]",
};

export function uniqueBy<T, K>(items: T[], keyOf: (item: T) => K) {
  return Array.from(new Map(items.map((item) => [keyOf(item), item])).values());
}

export function uniqueById<T extends { id: string }>(items: T[]) {
  return uniqueBy(items, (item) => item.id);
}

export { downloadBlob } from "@/lib/api/http";
