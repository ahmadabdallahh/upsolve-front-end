import type { MetadataRoute } from "next";

const PUBLIC_PATHS = ["/", "/demo", "/icpc", "/about", "/help", "/privacy", "/terms", "/support"];
const LAST_MODIFIED = new Date("2026-12-20T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://upsolve.xyz").replace(/\/$/, "");
  return PUBLIC_PATHS.map((path) => ({
    url: `${base}${path === "/" ? "" : path}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));
}
