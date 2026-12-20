import type { Messages } from "@/components/i18n-provider";

const STATIC_PAGE_PATHS = new Set([
  "/about",
  "/help",
  "/privacy",
  "/terms",
  "/support",
  "/demo",
  "/icpc",
]);

const AUTH_PAGE_PATHS = new Set([
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/auth/callback",
]);

const SHARED_NAMESPACES = [
  "Common",
  "LanguageToggle",
  "ThemeToggle",
  "Logo",
  "AppHeader",
  "Auth",
  "AuthExtra",
  "AuthPageShell",
  "Validation",
  // The app error boundary and RBAC/report chrome can render on any route.
  "ErrorPage",
  "Rbac",
] as const;
const AUTH_NAMESPACES = [...SHARED_NAMESPACES, "AuthPagesExtra", "TwoFactor"] as const;

const ROUTE_NAMESPACES: ReadonlyArray<{ prefix: string; namespaces: readonly string[] }> = [
  {
    prefix: "/dashboard",
    namespaces: [...SHARED_NAMESPACES, "Analysis", "AnalysisExtra", "Ai", "Training"],
  },
  {
    prefix: "/settings",
    namespaces: [...SHARED_NAMESPACES, "Settings", "Ai", "Rbac", "TwoFactor"],
  },
  {
    prefix: "/training",
    namespaces: [...SHARED_NAMESPACES, "Training"],
  },
  {
    prefix: "/contests",
    namespaces: [...SHARED_NAMESPACES, "Contests"],
  },
  {
    prefix: "/compare",
    namespaces: [...SHARED_NAMESPACES, "Compare"],
  },
  {
    prefix: "/reports",
    namespaces: [...SHARED_NAMESPACES, "Report", "ReportExtra", "LandingHeader"],
  },
  {
    prefix: "/shared",
    namespaces: [...SHARED_NAMESPACES, "Report", "ReportExtra", "SharedReport", "LandingHeader"],
  },
  {
    prefix: "/admin",
    namespaces: [...SHARED_NAMESPACES, "Admin", "Rbac", "Report", "ReportExtra"],
  },
  {
    prefix: "/coach",
    namespaces: [...SHARED_NAMESPACES, "Coach", "Report", "ReportExtra", "Settings"],
  },
];

function pick(source: Messages, namespaces: readonly string[]): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const namespace of namespaces) {
    result[namespace] = (source as Record<string, unknown>)[namespace];
  }
  return result;
}

export function pickClientMessages(
  pathname: string | null | undefined,
  messages: Messages,
): Messages {
  if (!pathname) return messages;
  if (pathname === "/") {
    return pick(messages, [...AUTH_NAMESPACES, "Landing", "LandingHeader"]) as unknown as Messages;
  }
  if (AUTH_PAGE_PATHS.has(pathname)) {
    return pick(messages, AUTH_NAMESPACES) as unknown as Messages;
  }
  if (STATIC_PAGE_PATHS.has(pathname)) {
    const source = messages as Messages & {
      Landing: Messages["Landing"];
      StaticPages: Messages["StaticPages"];
    };
    return {
      Common: source.Common,
      LanguageToggle: source.LanguageToggle,
      ThemeToggle: source.ThemeToggle,
      Logo: source.Logo,
      LandingHeader: source.LandingHeader,
      AppHeader: source.AppHeader,
      Landing: { footer: source.Landing.footer },
      StaticPages: { icpc: source.StaticPages.icpc },
      ErrorPage: source.ErrorPage,
      Rbac: source.Rbac,
    } as unknown as Messages;
  }
  const matched = ROUTE_NAMESPACES.find(
    (entry) => pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`),
  );
  if (matched) {
    return pick(messages, matched.namespaces) as unknown as Messages;
  }
  return messages;
}
