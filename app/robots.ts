import type { MetadataRoute } from "next";

function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://upsolve.xyz").replace(/\/$/, "");
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/auth/",
        "/reset-password",
        "/forgot-password",
        "/unsubscribe",
        "/verify-email",
        "/dashboard",
        "/settings",
        "/admin",
        "/coach",
        "/training",
        "/compare",
        "/reports",
        "/contests",
        "/shared/",
      ],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
