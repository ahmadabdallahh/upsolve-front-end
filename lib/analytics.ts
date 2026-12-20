type AnalyticsEvent =
  | "landing_view"
  | "signup_started"
  | "signup_submitted"
  | "email_verified"
  | "analysis_started"
  | "first_analysis_started"
  | "analysis_completed"
  | "plan_created"
  | "plan_completed"
  | "training_item_completed"
  | "week2_return"
  | "report_useful"
  | "training_item_feedback";

const STORAGE_KEY = "upsolve:analytics";

export const TOKEN_ROUTES = [
  "/shared",
  "/reset-password",
  "/auth/callback",
  "/unsubscribe",
  "/verify-email",
] as const;

function normalizedPath(pathname: string): string {
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // Keep the raw path when it is not valid percent-encoding.
  }
  return decoded.replace(/\/+$/, "") || "/";
}

export function isTokenRoute(pathname: string | null): boolean {
  if (!pathname) return true;
  const normalized = normalizedPath(pathname);
  return TOKEN_ROUTES.some((route) => normalized === route || normalized.startsWith(`${route}/`));
}

function tokenValue(value: string): boolean {
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    // Keep raw value.
  }
  if (isTokenRoute(decoded)) return true;
  const queryIndex = decoded.indexOf("?");
  if (queryIndex >= 0) {
    const nested = new URLSearchParams(decoded.slice(queryIndex + 1));
    for (const [key, nestedValue] of nested) {
      if (/token|code|state|challenge/i.test(key)) return true;
      if (isTokenRoute(nestedValue)) return true;
    }
  }
  return false;
}

export function hasTokenInSearch(search: string): boolean {
  if (!search) return false;
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  for (const [key, value] of params) {
    if (/token|code|state|challenge/i.test(key)) return true;
    if (tokenValue(value)) return true;
  }
  return false;
}

export function isTokenLocation(
  pathname: string | null = typeof window === "undefined" ? null : window.location.pathname,
  search: string = typeof window === "undefined" ? "" : window.location.search,
): boolean {
  return isTokenRoute(pathname) || hasTokenInSearch(search);
}

type PlausibleFn = ((event: string, options?: Record<string, unknown>) => void) & {
  q?: unknown[][];
};

function getPlausible(): PlausibleFn {
  const target = window as unknown as { plausible?: PlausibleFn };
  if (typeof target.plausible !== "function") {
    const queued: unknown[][] = [];
    const stub = ((...args: unknown[]) => {
      queued.push(args);
      if (queued.length > 200) queued.splice(0, queued.length - 200);
    }) as PlausibleFn;
    stub.q = queued;
    target.plausible = stub;
  }
  return target.plausible;
}

export function trackPageview() {
  if (typeof window === "undefined") return;
  if (isTokenLocation()) return;
  try {
    getPlausible()("pageview");
  } catch {
    // Third-party analytics must never break the app.
  }
}

export function track(event: AnalyticsEvent, properties: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const tokenRoute = isTokenLocation();
  const payload = { event, properties, at: new Date().toISOString() };
  if (!tokenRoute) {
    try {
      const queue = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown[];
      queue.push(payload);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(queue.slice(-200)));
    } catch {
      // Storage can be blocked.
    }
    const dataLayer = (window as unknown as { dataLayer?: unknown[] }).dataLayer;
    if (Array.isArray(dataLayer)) dataLayer.push({ event, ...properties });
    try {
      getPlausible()(event, { props: properties });
    } catch {
      // Third-party analytics must never break the app.
    }
  }
  window.dispatchEvent(new CustomEvent("upsolve:analytics", { detail: payload }));
}

export function trackReturnVisit() {
  if (typeof window === "undefined") return;
  const key = "upsolve:last-visit";
  try {
    const previous = Number(window.localStorage.getItem(key));
    if (previous && Date.now() - previous >= 7 * 24 * 60 * 60 * 1000) {
      track("week2_return");
    }
    window.localStorage.setItem(key, String(Date.now()));
  } catch {
    // Storage can be blocked.
  }
}

export function recordFeedback(
  kind: "report_useful" | "training_item_feedback",
  value: string,
  id?: string,
) {
  if (typeof window === "undefined") return;
  if (!isTokenLocation()) {
    try {
      const key = "upsolve:feedback";
      const list = JSON.parse(window.localStorage.getItem(key) ?? "[]") as unknown[];
      list.push({ kind, value, id, at: new Date().toISOString() });
      window.localStorage.setItem(key, JSON.stringify(list.slice(-200)));
    } catch {
      // Storage can be blocked.
    }
  }
  track(kind, { value, id });
}
