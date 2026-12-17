import type { UserRole } from "@/lib/api/contracts";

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

export function uniqueById<T extends { id: string }>(items: T[]) {
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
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
  URL.revokeObjectURL(url);
}
