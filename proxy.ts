import { NextResponse, type NextRequest } from "next/server";
import { buildCsp } from "@/lib/csp";
import { isTokenLocation } from "@/lib/analytics";

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(
    process.env.NEXT_PUBLIC_API_BASE_URL,
    nonce,
    process.env.NODE_ENV === "development",
  );
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  if (isTokenLocation(request.nextUrl.pathname, request.nextUrl.search)) {
    response.headers.set("Referrer-Policy", "no-referrer");
  }
  if (
    isTokenLocation(request.nextUrl.pathname, "") ||
    request.nextUrl.pathname.replace(/\/+$/, "").startsWith("/shared")
  ) {
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

export const config = {
  matcher: [
    // Match all page routes except API/static assets. Prefetch requests must also receive
    // the per-request CSP and nonce; otherwise a prefetch header can bypass the proxy.
    "/((?!api/|_next/static/|_next/image/|favicon.ico$|icon.svg$|badge.svg$|robots.txt$|sitemap.xml$|manifest.webmanifest$|security.txt$|.well-known/security.txt$).*)",
  ],
};
