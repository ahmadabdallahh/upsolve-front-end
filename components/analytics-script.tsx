"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

const TOKEN_ROUTES = ["/reset-password", "/auth/callback", "/unsubscribe", "/verify-email"];

export function isTokenRoute(pathname: string | null): boolean {
  if (!pathname) return true;
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return TOKEN_ROUTES.some((route) => normalized === route || normalized.startsWith(`${route}/`));
}

export function AnalyticsScript({ domain }: { domain: string }) {
  const pathname = usePathname();
  if (isTokenRoute(pathname)) return null;
  return (
    <Script
      defer
      data-domain={domain}
      src="https://plausible.io/js/script.js"
      strategy="afterInteractive"
    />
  );
}
