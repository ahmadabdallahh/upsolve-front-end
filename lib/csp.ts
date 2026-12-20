export function buildCsp(
  apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL,
  nonce?: string,
  isDev = process.env.NODE_ENV === "development",
) {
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
  const scriptSrc = [
    "'self'",
    nonce ? `'nonce-${nonce}'` : undefined,
    nonce ? "'strict-dynamic'" : "'unsafe-inline'",
    analyticsOrigin,
    isDev ? "'unsafe-eval'" : undefined,
  ]
    .filter(Boolean)
    .join(" ");
  return [
    "default-src 'self'",
    // Nonce + strict-dynamic allow Next.js hydration/streaming scripts without unsafe-inline.
    `script-src ${scriptSrc}`,
    // Inline style attributes (e.g. charts, global error) still need style-src unsafe-inline.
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
