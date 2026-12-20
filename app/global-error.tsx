"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
type Locale = "en" | "ar";

// Keep the root error boundary standalone: avoid shipping full i18n catalogs on hard failures.
const ERROR_COPY: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    description: string;
    retry: string;
    dashboard: string;
    home: string;
  }
> = {
  en: {
    eyebrow: "Upsolve · Error",
    title: "This page hit a snag.",
    description:
      "Something went wrong while rendering this page. Retry, or head back to your dashboard.",
    retry: "Try again",
    dashboard: "Dashboard",
    home: "Home",
  },
  ar: {
    eyebrow: "Upsolve · خطأ",
    title: "حدث خلل في هذه الصفحة.",
    description: "حدث خطأ أثناء عرض هذه الصفحة. أعد المحاولة أو عد إلى لوحة التحكم.",
    retry: "حاول مرة أخرى",
    dashboard: "لوحة التحكم",
    home: "الرئيسية",
  },
};

function detectLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const stored = window.localStorage.getItem("language");
    if (stored === "ar" || stored === "en") return stored;
  } catch {
    // Storage can be blocked.
  }
  try {
    const match = document.cookie.match(/(?:^|; )language=(en|ar)/);
    if (match) return match[1] as Locale;
  } catch {
    // Cookies can be blocked.
  }
  if (typeof document !== "undefined") {
    const lang = document.documentElement.lang;
    if (lang === "ar" || lang === "en") return lang;
  }
  return "en";
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [locale] = useState<Locale>(() => detectLocale());
  const copy = ERROR_COPY[locale];

  useEffect(() => {
    console.error(error);
  }, [error]);

  const detail = process.env.NODE_ENV === "production" ? null : error.message;

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-theme="dark"
      suppressHydrationWarning
    >
      <body
        style={{
          background: "#101010",
          color: "#f2f0ea",
          fontFamily:
            locale === "ar"
              ? "var(--font-arabic), 'IBM Plex Sans Arabic', sans-serif"
              : "var(--font-bricolage), 'Bricolage Grotesque', sans-serif",
          padding: 32,
        }}
      >
        <main
          id="main-content"
          role="alert"
          style={{
            maxWidth: 640,
            margin: "48px auto",
            border: "1px solid #666666",
            background: "#161616",
            padding: 32,
            boxShadow: "8px 8px 0 #ff4b1f",
          }}
        >
          <p
            style={{
              fontSize: 12,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: "#a9a69c",
              margin: 0,
            }}
          >
            {copy.eyebrow}
          </p>
          <h1 style={{ fontSize: 32, margin: "12px 0", lineHeight: 1.05 }}>{copy.title}</h1>
          <p style={{ color: "#a9a69c", lineHeight: 1.6 }}>{copy.description}</p>
          {detail ? (
            <p
              dir="ltr"
              style={{
                color: "#a9a69c",
                fontFamily: "monospace",
                fontSize: 13,
                marginTop: 16,
                overflowWrap: "anywhere",
              }}
            >
              {detail}
            </p>
          ) : null}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                border: "1px solid #ff4b1f",
                background: "#ff4b1f",
                color: "#101010",
                padding: "12px 18px",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              {copy.retry}
            </button>
            <Link
              href="/dashboard"
              style={{
                border: "1px solid #666666",
                color: "#f2f0ea",
                padding: "12px 18px",
                textDecoration: "none",
              }}
            >
              {copy.dashboard}
            </Link>
            <Link
              href="/"
              style={{
                border: "1px solid #666666",
                color: "#f2f0ea",
                padding: "12px 18px",
                textDecoration: "none",
              }}
            >
              {copy.home}
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
