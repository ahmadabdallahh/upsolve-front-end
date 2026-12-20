import { describe, expect, it } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";

describe("SEO routes", () => {
  it("publishes robots.txt with the sitemap URL", () => {
    const result = robots();
    expect(result.rules).toMatchObject({ userAgent: "*", allow: "/" });
    expect(result.sitemap).toMatch(/\/sitemap\.xml$/);
  });

  it("publishes public pages in sitemap.xml", () => {
    const urls = sitemap().map((entry) => new URL(entry.url).pathname);
    expect(urls).toEqual(
      expect.arrayContaining(["/", "/demo", "/about", "/help", "/privacy", "/terms", "/support"]),
    );
    expect(urls).not.toContain("/dashboard");
    expect(urls).not.toContain("/settings");
  });
});
