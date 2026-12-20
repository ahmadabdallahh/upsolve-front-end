import Link from "next/link";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { LegalLinks } from "@/components/legal-links";
import { Logo } from "@/components/logo";
import { buttonStyles } from "@/components/ui/button-styles";

const LINK_CLASS =
  "inline-flex min-h-control items-center font-mono text-label uppercase tracking-label text-[var(--text-2)] hover:text-[var(--accent)]";

export async function StaticPageShell({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  const t = await getTranslations("StaticPages");
  const tFooter = await getTranslations("Landing.footer");
  const tHeader = await getTranslations("LandingHeader");
  const tApp = await getTranslations("AppHeader");
  const hasSession = (await cookies()).has("cfai.sid");

  const navLinks = [
    { href: "/", label: t("home") },
    { href: "/help", label: tFooter("help") },
    { href: "/privacy", label: tFooter("privacy") },
    { href: "/terms", label: tFooter("terms") },
    { href: "/support", label: tFooter("support") },
  ];
  const authLinks = hasSession ? (
    <Link href="/dashboard" className={buttonStyles({ compact: true })}>
      {tApp("dashboard")}
    </Link>
  ) : (
    <>
      <Link href="/login" className={LINK_CLASS}>
        {tFooter("login")}
      </Link>
      <Link href="/signup" className={buttonStyles({ compact: true })}>
        {tHeader("signup")}
      </Link>
    </>
  );

  return (
    <div className="min-h-dvh">
      <header className="border-b border-[var(--line-2)] bg-[var(--surface)]">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3 sm:px-8">
          <Logo />
          <nav
            aria-label={tHeader("primaryNav")}
            className="flex flex-wrap items-center gap-x-4 gap-y-1"
          >
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className={LINK_CLASS}>
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-3">{authLinks}</div>
        </div>
      </header>
      <main id="main-content" className="mx-auto grid w-full max-w-4xl gap-6 px-5 py-12 sm:px-8">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display-title max-w-3xl">{title}</h1>
        <div className="prose-static grid gap-5 text-sm leading-7 text-[var(--text-2)] [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:uppercase [&_h2]:text-[var(--text)] [&_a]:text-[var(--accent)] [&_a]:underline">
          {children}
        </div>
      </main>
      <footer className="border-t border-[var(--line-2)] bg-[var(--surface)]">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 px-5 py-6 sm:px-8">
          <nav
            aria-label={tFooter("company")}
            className="flex flex-wrap items-center gap-x-4 gap-y-1"
          >
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className={LINK_CLASS}>
                {link.label}
              </Link>
            ))}
          </nav>
          <LegalLinks className="justify-start" />
        </div>
      </footer>
    </div>
  );
}
