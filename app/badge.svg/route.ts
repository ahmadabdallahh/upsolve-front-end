export function GET() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="28" role="img" aria-label="Upsolve report"><rect width="150" height="28" fill="#101010"/><rect x="1" y="1" width="58" height="26" fill="#ff4b1f"/><text x="30" y="18" font-family="monospace" font-size="11" font-weight="700" text-anchor="middle" fill="#101010">UPSOLVE</text><text x="104" y="18" font-family="monospace" font-size="10" text-anchor="middle" fill="#f2f0ea">CF REPORT</text></svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
      "Cross-Origin-Resource-Policy": "cross-origin",
    },
  });
}
