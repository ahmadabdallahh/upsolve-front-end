import { describe, expect, it } from "vitest";
import nextConfig, { buildCsp, validateClientBaseUrl } from "./next.config";

describe("security headers config", () => {
  it("sets CSP, clickjacking, nosniff, referrer, and permissions headers", async () => {
    const rules = await nextConfig.headers!();
    const all = rules.find((rule) => rule.source === "/:path*");
    const headers = new Map((all?.headers ?? []).map((header) => [header.key, header.value]));
    const csp = headers.get("Content-Security-Policy") ?? "";

    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toMatch(/connect-src 'self'( http:\/\/localhost:8000)?;/);
    expect(csp).not.toContain("connect-src 'self' http: https:");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Strict-Transport-Security")).toBe(
      "max-age=31536000; includeSubDomains; preload",
    );
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
  });

  it("restricts connect-src to self and the configured API origin", () => {
    expect(buildCsp("/api/v1")).toContain("connect-src 'self';");
    expect(buildCsp("https://api.example.com/api/v1")).toContain(
      "connect-src 'self' https://api.example.com;",
    );
  });

  it("validates NEXT_PUBLIC_API_BASE_URL shape", () => {
    expect(validateClientBaseUrl("/api/v1/")).toBe("/api/v1");
    expect(validateClientBaseUrl("http://localhost:8000/api/v1")).toBe(
      "http://localhost:8000/api/v1",
    );
    expect(() => validateClientBaseUrl("")).toThrow(/NEXT_PUBLIC_API_BASE_URL/);
    expect(() => validateClientBaseUrl("http://localhost:8000")).toThrow(/\/api\/v1/);
  });

  it("uses no-referrer on token-bearing routes", async () => {
    const rules = await nextConfig.headers!();
    for (const source of ["/auth/callback", "/reset-password", "/unsubscribe", "/verify-email"]) {
      const rule = rules.find((entry) => entry.source === source);
      expect(rule?.headers).toContainEqual({ key: "Referrer-Policy", value: "no-referrer" });
    }
  });

  it("redirects www to apex using configurable domains", async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects[0]).toMatchObject({
      has: [{ type: "host", value: "www.upsolve.xyz" }],
      destination: "https://upsolve.xyz/:path*",
      permanent: true,
    });
  });

  it("requires an explicit API proxy target at startup", () => {
    const original = process.env.API_PROXY_TARGET;
    expect(original).toBeTruthy();
    expect(original).not.toBe("https://upsolve-backend.vercel.app");
  });
});
