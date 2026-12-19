import { describe, expect, it } from "vitest";
import nextConfig from "./next.config";

describe("security headers config", () => {
  it("sets CSP, clickjacking, nosniff, referrer, and permissions headers", async () => {
    const rules = await nextConfig.headers!();
    const all = rules.find((rule) => rule.source === "/:path*");
    const headers = new Map((all?.headers ?? []).map((header) => [header.key, header.value]));

    expect(headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
  });

  it("uses no-referrer on token-bearing routes", async () => {
    const rules = await nextConfig.headers!();
    for (const source of ["/auth/callback", "/reset-password"]) {
      const rule = rules.find((entry) => entry.source === source);
      expect(rule?.headers).toContainEqual({ key: "Referrer-Policy", value: "no-referrer" });
    }
  });

  it("redirects www to apex", async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects[0]).toMatchObject({
      has: [{ type: "host", value: "www.upsolve.xyz" }],
      destination: "https://upsolve.xyz/:path*",
      permanent: true,
    });
  });
});
