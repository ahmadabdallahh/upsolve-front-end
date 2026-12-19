import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Bricolage_Grotesque, Geist_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import { Providers } from "@/components/providers";
import type { Language } from "@/lib/language";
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

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Landing");
  return {
    title: {
      default: t("metaTitle"),
      template: "%s — Upsolve",
    },
    description: t("metaDescription"),
  };
}

const bootScript = `try{var t=localStorage.getItem("theme");var d=document.documentElement;if(t==="light"||t==="dark"){d.dataset.theme=t}else if(window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches){d.dataset.theme="light"}else{d.dataset.theme="dark"}}catch(e){document.documentElement.dataset.theme="dark"}try{var p=JSON.parse(localStorage.getItem("upsolve:preferences")||"null");if(p&&p.tableDensity){document.documentElement.dataset.tableDensity=p.tableDensity}}catch(e){}try{var m=document.cookie.match(/(?:^|; )language=(en|ar)/);var l=m?m[1]:(localStorage.getItem("language")==="ar"?"ar":"en");localStorage.setItem("language",l);document.documentElement.lang=l;document.documentElement.dir=l==="ar"?"rtl":"ltr";document.cookie="language="+l+"; path=/; max-age=31536000; SameSite=Lax"}catch(e){document.documentElement.lang="en";document.documentElement.dir="ltr"}`;

export const instant = false;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = (await getLocale()) as Language;
  const t = await getTranslations("Common");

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
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="min-h-full bg-[var(--bg)] font-sans text-[var(--text)]">
        <a href="#main-content" className="skip-link">{t("skipToContent")}</a>
        <Providers initialLocale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
