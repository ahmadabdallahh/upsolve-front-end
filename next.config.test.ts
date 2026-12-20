import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import nextConfig, {
  buildCsp,
  validateClientBaseUrl,
  validatePreviewApiTarget,
} from "./next.config";
import { config as proxyConfig, proxy } from "./proxy";

describe("security headers config", () => {
  it("sets clickjacking, nosniff, referrer, and permissions headers without duplicating CSP", async () => {
    const rules = await nextConfig.headers!();
    const all = rules.find((rule) => rule.source === "/:path*");
    const headers = new Map((all?.headers ?? []).map((header) => [header.key, header.value]));

    expect(headers.has("Content-Security-Policy")).toBe(false);
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Strict-Transport-Security")).toBe(
      "max-age=31536000; includeSubDomains; preload",
    );
    expect(headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin-allow-popups");
    expect(headers.get("Cross-Origin-Resource-Policy")).toBe("same-origin");
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
  });

  it("builds a nonce-based CSP without script-src unsafe-inline", () => {
    const csp = buildCsp("/api/v1", "test-nonce", false);

    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("script-src 'self' 'nonce-test-nonce' 'strict-dynamic';");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("connect-src 'self';");
    expect(csp).toMatch(/connect-src 'self'( http:\/\/localhost:8000)?;/);
    expect(csp).not.toContain("connect-src 'self' http: https:");
  });

  it("sets a fresh nonce and CSP header per request in proxy", () => {
    const first = proxy(new NextRequest("http://localhost:3001/demo"));
    const second = proxy(new NextRequest("http://localhost:3001/demo"));
    const firstCsp = first.headers.get("Content-Security-Policy") ?? "";
    const secondCsp = second.headers.get("Content-Security-Policy") ?? "";

    expect(firstCsp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
    expect(firstCsp).toContain("connect-src 'self'");
    expect(firstCsp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(firstCsp).not.toBe(secondCsp);
  });

  it("still sets CSP/nonce for prefetch requests and overwrites a spoofed x-nonce", () => {
    const request = new NextRequest("http://localhost:3001/demo", {
      headers: { purpose: "prefetch", "x-nonce": "attacker-nonce" },
    });
    const response = proxy(request);
    const csp = response.headers.get("Content-Security-Policy") ?? "";
    const forwardedNonce = response.headers.get("x-middleware-request-x-nonce");
    const cspNonce = csp.match(/'nonce-([^']+)'/)?.[1];

    expect(cspNonce).toBeTruthy();
    expect(forwardedNonce).toBe(cspNonce);
    expect(forwardedNonce).not.toBe("attacker-nonce");
  });

  it("matches prefetch requests by dropping matcher missing conditions", () => {
    const matchers = Array.isArray(proxyConfig.matcher)
      ? proxyConfig.matcher
      : [proxyConfig.matcher];
    for (const matcher of matchers) {
      if (typeof matcher === "object") expect(matcher).not.toHaveProperty("missing");
    }
  });

  it("matches HTML routes that end in a static-looking extension", () => {
    const matchers = Array.isArray(proxyConfig.matcher)
      ? proxyConfig.matcher
      : [proxyConfig.matcher];
    expect(matchers.length).toBeGreaterThan(0);
    expect(matchers[0]).not.toContain(".*\\.(?:svg");
  });

  it("allows cross-origin embedding for shared badges and shared OG images", async () => {
    const rules = await nextConfig.headers!();
    expect(rules.find((rule) => rule.source === "/badge.svg")?.headers).toContainEqual({
      key: "Cross-Origin-Resource-Policy",
      value: "cross-origin",
    });
    expect(
      rules.find((rule) => rule.source === "/shared/:path*/opengraph-image")?.headers,
    ).toContainEqual({ key: "Cross-Origin-Resource-Policy", value: "cross-origin" });
    expect(rules.find((rule) => rule.source === "/shared/:path*")?.headers).toContainEqual({
      key: "Referrer-Policy",
      value: "no-referrer",
    });
  });

  it("rejects preview deployments proxying to production unless explicitly allowed", () => {
    expect(() =>
      validatePreviewApiTarget({
        vercelEnv: "preview",
        apiProxyTarget: "https://upsolve-backend.vercel.app",
        allowPreviewProdApi: undefined,
      }),
    ).toThrow(/ALLOW_PREVIEW_PROD_API/);

    expect(() =>
      validatePreviewApiTarget({
        vercelEnv: "preview",
        apiProxyTarget: "https://upsolve-backend.vercel.app/",
        allowPreviewProdApi: "true",
      }),
    ).not.toThrow();

    expect(() =>
      validatePreviewApiTarget({
        vercelEnv: "preview",
        apiProxyTarget: "https://preview-backend.vercel.app",
        allowPreviewProdApi: undefined,
      }),
    ).not.toThrow();

    for (const target of [
      "https://UPSOLVE-BACKEND.VERCEL.APP",
      "https://upsolve-backend.vercel.app.",
      "https://upsolve-backend.vercel.app:443",
      "http://upsolve-backend.vercel.app",
      "https://upsolve-backend%2evercel.app",
    ]) {
      expect(() =>
        validatePreviewApiTarget({
          vercelEnv: "preview",
          apiProxyTarget: target,
          allowPreviewProdApi: undefined,
        }),
      ).toThrow(/ALLOW_PREVIEW_PROD_API/);
    }
    expect(() =>
      validatePreviewApiTarget({
        vercelEnv: "preview",
        apiProxyTarget: "https://user:pass@upsolve-backend.vercel.app",
      }),
    ).toThrow(/API_PROXY_TARGET/);

    expect(() =>
      validatePreviewApiTarget({
        vercelEnv: "production",
        apiProxyTarget: "https://upsolve-backend.vercel.app",
        allowPreviewProdApi: undefined,
      }),
    ).not.toThrow();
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
