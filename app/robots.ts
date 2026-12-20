import type { MetadataRoute } from "next";

function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://upsolve.xyz").replace(/\/$/, "");
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/auth/", "/reset-password"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
