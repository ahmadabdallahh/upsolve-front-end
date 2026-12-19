"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" dir="ltr" data-theme="dark">
      <body
        style={{ background: "#101010", color: "#f2f0ea", fontFamily: "sans-serif", padding: 32 }}
      >
        <main
          id="main-content"
          style={{ maxWidth: 640, margin: "48px auto", border: "1px solid #4a4a4a", padding: 32 }}
        >
          <p
            style={{ fontSize: 12, letterSpacing: 2, textTransform: "uppercase", color: "#a9a69c" }}
          >
            Upsolve
          </p>
          <h1 style={{ fontSize: 32, margin: "12px 0" }}>Something went wrong</h1>
          <p style={{ color: "#a9a69c" }}>
            {error.message || "A client error interrupted this page."}
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                border: "1px solid #ff4b1f",
                background: "#ff4b1f",
                color: "#101010",
                padding: "12px 18px",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <Link
              href="/"
              style={{ border: "1px solid #4a4a4a", color: "#f2f0ea", padding: "12px 18px" }}
            >
              Home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
