import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { Bricolage_Grotesque, Geist_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import { Providers } from "@/components/providers";
import { AnalyticsScript } from "@/components/analytics-script";
import type { Language } from "@/lib/language";
import { pickClientMessages } from "@/lib/client-messages";
import { loadLocaleCatalog } from "@/lib/locale-catalog";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const arabic = IBM_Plex_Sans_Arabic({
  weight: ["400", "500", "600", "700"],
  subsets: ["arabic"],
  variable: "--font-arabic",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#101010" },
    { media: "(prefers-color-scheme: light)", color: "#f2f0ea" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Landing");
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://upsolve.xyz"),
    title: {
      default: title,
      template: "%s — Upsolve",
    },
    description,
    alternates: {
      canonical: "./",
    },
    manifest: "/manifest.webmanifest",
    verification: {
      google: "TEYklZ1R6h34BkhcU6pd5--8_zsAdcSX5p7Kn3w0Ui8",
    },
    openGraph: {
      title,
      description,
      siteName: "Upsolve",
      type: "website",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/opengraph-image"],
    },
  };
}

const bootScript = `try{var t=localStorage.getItem("theme");var d=document.documentElement;if(t==="light"||t==="dark"){d.dataset.theme=t}else if(window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches){d.dataset.theme="light"}else{d.dataset.theme="dark"}document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",d.dataset.theme==="light"?"#f2f0ea":"#101010")})}catch(e){document.documentElement.dataset.theme="dark"}try{var p=JSON.parse(localStorage.getItem("upsolve:preferences")||"null");if(p&&p.tableDensity){document.documentElement.dataset.tableDensity=p.tableDensity}}catch(e){}try{var m=document.cookie.match(/(?:^|; )language=(en|ar)/);var stored=localStorage.getItem("language");var serverLang=document.documentElement.lang==="ar"?"ar":"en";var l=m?m[1]:(stored==="ar"||stored==="en"?stored:serverLang);localStorage.setItem("language",l);document.documentElement.lang=l;document.documentElement.dir=l==="ar"?"rtl":"ltr";document.cookie="language="+l+"; path=/; max-age=31536000; SameSite=Lax"+(window.location.protocol==="https:"?"; Secure":"")}catch(e){document.documentElement.lang="en";document.documentElement.dir="ltr"}`;
export const instant = false;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = (await getLocale()) as Language;
  const messages = await loadLocaleCatalog(locale);
  const t = await getTranslations("Common");
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  const clientMessages = pickClientMessages(requestHeaders.get("x-pathname"), messages);

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${bricolage.variable} ${geistMono.variable} ${arabic.variable} h-full antialiased`}
    >
      <head>
        <meta name="theme-color" content="#101010" />
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: bootScript }} />
        {process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ? (
          <AnalyticsScript domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN} />
        ) : null}
      </head>
      <body className="min-h-full bg-[var(--bg)] font-sans text-[var(--text)]">
        <a href="#main-content" className="skip-link">
          {t("skipToContent")}
        </a>
        <Providers
          initialLocale={locale}
          initialMessages={clientMessages}
          initialComplete={clientMessages === messages}
        >
          {children}
        </Providers>
      </body>
    </html>
  );
}
