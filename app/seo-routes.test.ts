import { describe, expect, it } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";
import { GET as securityTxt } from "./security.txt/route";
import { GET as wellKnownSecurityTxt } from "./.well-known/security.txt/route";

describe("SEO routes", () => {
  it("publishes robots.txt with the sitemap URL and private route disallows", () => {
    const result = robots();
    expect(result.rules).toMatchObject({ userAgent: "*", allow: "/" });
    expect(result.rules).toMatchObject({
      disallow: expect.arrayContaining([
        "/auth/",
        "/reset-password",
        "/unsubscribe",
        "/verify-email",
        "/dashboard",
        "/settings",
        "/training",
        "/shared/",
      ]),
    });
    expect(result.sitemap).toMatch(/\/sitemap\.xml$/);
  });

  it("publishes public pages in sitemap.xml", () => {
    const urls = sitemap().map((entry) => new URL(entry.url).pathname);
    expect(urls).toEqual(
      expect.arrayContaining([
        "/",
        "/demo",
        "/icpc",
        "/about",
        "/help",
        "/privacy",
        "/terms",
        "/support",
      ]),
    );
    expect(urls).not.toContain("/login");
    expect(urls).not.toContain("/signup");
    expect(urls).not.toContain("/dashboard");
    expect(urls).not.toContain("/settings");
    expect(urls).not.toContain("/unsubscribe");
    const lastModified = sitemap().map((entry) => entry.lastModified);
    expect(
      new Set(
        lastModified.map((date) =>
          (date instanceof Date ? date : new Date(date ?? 0)).toISOString(),
        ),
      ),
    ).toEqual(new Set(["2026-12-20T00:00:00.000Z"]));
  });

  it("publishes security.txt as plain text with a future expiry", async () => {
    const response = securityTxt();
    expect(response.headers.get("content-type")).toContain("text/plain");
    const body = await response.text();
    expect(body).toContain("Contact: mailto:support@upsolve.xyz");
    expect(body).toContain("Preferred-Languages: en, ar");
    const expires = body.match(/^Expires: (.+)$/m)?.[1];
    expect(expires).toBeTruthy();
    expect(new Date(expires ?? "").getTime()).toBeGreaterThan(Date.now());
  });

  it("serves the same security.txt content at /.well-known/security.txt", async () => {
    const canonical = await securityTxt().text();
    const wellKnown = await wellKnownSecurityTxt().text();
    expect(wellKnown).toBe(canonical);
  });
});
