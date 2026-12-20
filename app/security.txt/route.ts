const SECURITY_TXT = [
  "Contact: mailto:support@upsolve.xyz",
  "Expires: 2027-12-31T23:59:59.000Z",
  "Preferred-Languages: en, ar",
  "Canonical: https://upsolve.xyz/.well-known/security.txt",
  "",
].join("\n");

export function GET() {
  return new Response(SECURITY_TXT, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=86400",
    },
  });
}
