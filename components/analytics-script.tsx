"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isTokenRoute, trackPageview } from "@/lib/analytics";

export { isTokenRoute } from "@/lib/analytics";

export function AnalyticsScript({ domain }: { domain: string }) {
  const pathname = usePathname();
  const excluded = isTokenRoute(pathname);

  useEffect(() => {
    if (!excluded) trackPageview();
  }, [excluded, pathname]);

  if (excluded) return null;
  return (
    <Script
      defer
      data-domain={domain}
      src="https://plausible.io/js/script.manual.js"
      strategy="afterInteractive"
    />
  );
}
