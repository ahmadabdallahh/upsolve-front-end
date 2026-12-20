import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required. Copy .env.example to .env.local and set ${name}.`);
  }
  return value;
}

export function validateClientBaseUrl(value = process.env.NEXT_PUBLIC_API_BASE_URL) {
  const configured = value?.trim();
  if (!configured) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is required (for example /api/v1 or http://localhost:8000/api/v1).",
    );
  }
  if (configured === "/api/v1" || configured === "/api/v1/") return "/api/v1";
  try {
    const url = new URL(configured);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error();
    if (url.username || url.password || url.search || url.hash) throw new Error();
    if (url.pathname !== "/api/v1" && url.pathname !== "/api/v1/") throw new Error();
    return `${url.origin}/api/v1`;
  } catch {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL must be a same-origin path or HTTP(S) origin followed by /api/v1 (for example /api/v1).",
    );
  }
}

export { buildCsp } from "./lib/csp";

const PRODUCTION_BACKEND_ORIGIN = "https://upsolve-backend.vercel.app";

function normalizedHostname(rawHostname: string): string | null {
  let decoded = rawHostname;
  try {
    decoded = decodeURIComponent(rawHostname);
  } catch {
    return null;
  }
  const host = decoded.trim().toLowerCase().replace(/\.$/, "");
  if (!host || /[/@\\?#%]/.test(host)) return null;
  return host;
}

function normalizedOrigin(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (url.username || url.password || url.search || url.hash) return null;
    if (url.pathname !== "/" && url.pathname !== "") return null;
    const host = normalizedHostname(url.hostname);
    if (!host) return null;
    const port = url.port ? `:${url.port}` : "";
    return `${url.protocol}//${host}${port}`;
  } catch {
    return null;
  }
}

export function validatePreviewApiTarget(
  options: {
    vercelEnv?: string;
    apiProxyTarget?: string;
    allowPreviewProdApi?: string;
  } = {},
) {
  const vercelEnv = options.vercelEnv ?? process.env.VERCEL_ENV;
  const apiProxyTarget = options.apiProxyTarget ?? process.env.API_PROXY_TARGET;
  const allowPreviewProdApi = options.allowPreviewProdApi ?? process.env.ALLOW_PREVIEW_PROD_API;
  if (apiProxyTarget === undefined || apiProxyTarget.trim() === "") return;
  const target = normalizedOrigin(apiProxyTarget);
  if (!target) {
    throw new Error(
      "API_PROXY_TARGET must be an HTTP(S) origin without credentials, query, or hash.",
    );
  }
  if (vercelEnv?.trim().toLowerCase() !== "preview") return;
  const production = normalizedOrigin(PRODUCTION_BACKEND_ORIGIN);
  const targetHost = normalizedHostname(new URL(target).hostname);
  const productionHost = production ? normalizedHostname(new URL(production).hostname) : null;
  if (targetHost && targetHost === productionHost && allowPreviewProdApi !== "true") {
    throw new Error(
      "Preview deployments must not proxy to the production backend " +
        `(${PRODUCTION_BACKEND_ORIGIN}). Set API_PROXY_TARGET to a preview backend or set ` +
        "ALLOW_PREVIEW_PROD_API=true explicitly.",
    );
  }
}

// Validate NEXT_PUBLIC_API_BASE_URL at startup; CSP itself is built per request in proxy.ts.
validateClientBaseUrl();
const backendOrigin = requireEnv("API_PROXY_TARGET").replace(/\/$/, "");
validatePreviewApiTarget();
const apexHost = process.env.APEX_HOST?.trim() || "upsolve.xyz";
const wwwHost = process.env.WWW_HOST?.trim() || `www.${apexHost}`;

const nextConfig: NextConfig = {
  // cacheComponents + partialPrefetching back the App Router's static shell and prefetch behavior.
  // Every data-dependent page opts out with `instant = false`.
  // experimental.agentFeedback was removed because it rewrote AGENTS.md during next dev.
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    // CSP is set per-request in proxy.ts with a fresh nonce; keep other security headers here.
    const baseHeaders = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
      { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
    ];
    return [
      { source: "/:path*", headers: baseHeaders },
      ...["/auth/callback", "/reset-password", "/unsubscribe", "/verify-email"].map((source) => ({
        source,
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      })),
      {
        source: "/shared/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/badge.svg",
        headers: [{ key: "Cross-Origin-Resource-Policy", value: "cross-origin" }],
      },
      {
        source: "/shared/:path*/opengraph-image",
        headers: [{ key: "Cross-Origin-Resource-Policy", value: "cross-origin" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: wwwHost }],
        destination: `https://${apexHost}/:path*`,
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendOrigin}/api/v1/:path*`,
      },
    ];
  },
  // Tailwind v4 is wired through the Turbopack CSS loader below; keep this rule in sync with the
  // @tailwindcss/turbopack devDependency. Bun-only trustedDependencies are documented in README.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
