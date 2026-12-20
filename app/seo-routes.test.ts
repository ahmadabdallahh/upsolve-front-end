import { describe, expect, it } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";
import { GET as securityTxt } from "./security.txt/route";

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
        "/about",
        "/help",
        "/privacy",
        "/terms",
        "/support",
        "/login",
        "/signup",
      ]),
    );
    expect(urls).not.toContain("/dashboard");
    expect(urls).not.toContain("/settings");
    expect(urls).not.toContain("/unsubscribe");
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
});
