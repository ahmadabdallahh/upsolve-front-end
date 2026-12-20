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
  if (!/^(https?:\/\/[^/\s]+)?\/api\/v1\/?$/.test(configured)) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL must be a same-origin path or HTTP(S) origin followed by /api/v1 (for example /api/v1).",
    );
  }
  return configured.replace(/\/$/, "");
}

export function buildCsp(apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL) {
  let apiOrigin = "'self'";
  if (apiBaseUrl && /^https?:\/\//.test(apiBaseUrl)) {
    apiOrigin = new URL(apiBaseUrl).origin;
  }
  const analyticsOrigin = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN
    ? "https://plausible.io"
    : undefined;
  const connectSrc = ["'self'", apiOrigin, analyticsOrigin]
    .filter((item, index, list) => item && list.indexOf(item) === index)
    .join(" ");
  const imgSrc = ["'self'", "data:", "blob:", apiOrigin]
    .filter((item, index, list) => list.indexOf(item) === index)
    .join(" ");
  return [
    "default-src 'self'",
    // Next.js injects inline hydration/streaming scripts; unsafe-eval is no longer needed.
    `script-src 'self' 'unsafe-inline'${process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ? " https://plausible.io" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    "frame-ancestors 'none'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

const clientBaseUrl = validateClientBaseUrl();
const backendOrigin = requireEnv("API_PROXY_TARGET").replace(/\/$/, "");
const apexHost = process.env.APEX_HOST?.trim() || "upsolve.xyz";
const wwwHost = process.env.WWW_HOST?.trim() || `www.${apexHost}`;

const nextConfig: NextConfig = {
  // cacheComponents + partialPrefetching back the App Router's static shell and prefetch behavior.
  // Every data-dependent page opts out with `instant = false`.
  // experimental.agentFeedback was removed because it rewrote AGENTS.md during next dev.
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    const csp = buildCsp(clientBaseUrl);
    const baseHeaders = [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
    ];
    return [
      { source: "/:path*", headers: baseHeaders },
      ...["/auth/callback", "/reset-password", "/unsubscribe", "/verify-email"].map((source) => ({
        source,
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      })),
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
