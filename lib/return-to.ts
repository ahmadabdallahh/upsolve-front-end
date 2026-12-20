/** Validates a same-origin path safe for post-login redirects (rejects //evil and absolute URLs). */
export function safeNextPath(raw?: string | null): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (value.includes("://")) return null;
  try {
    const url = new URL(value, "https://upsolve.local");
    if (url.origin !== "https://upsolve.local") return null;
    if (url.pathname.startsWith("/api/") || url.pathname === "/api") return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export function currentPathWithSearch(): string {
  if (typeof window === "undefined") return "/dashboard";
  return `${window.location.pathname}${window.location.search}`;
}

export function loginPath(next?: string | null, reason?: "expired" | "required"): string {
  const params = new URLSearchParams();
  const safe = safeNextPath(next);
  if (safe && safe !== "/login") params.set("next", safe);
  if (reason) params.set("reason", reason);
  const query = params.toString();
  return query ? `/login?${query}` : "/login";
}

export function verifyEmailPath(email?: string | null, next?: string | null): string {
  const params = new URLSearchParams();
  if (email) params.set("email", email);
  const safe = safeNextPath(next);
  if (safe) params.set("next", safe);
  const query = params.toString();
  return query ? `/verify-email?${query}` : "/verify-email";
}
