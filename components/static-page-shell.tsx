import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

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
  return (
    <div className="min-h-dvh">
      <header className="border-b border-[var(--line-2)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-5 sm:px-8">
          <Logo />
          <Link
            href="/"
            className="inline-flex min-h-control items-center font-mono text-label uppercase tracking-label text-[var(--text-2)] hover:text-[var(--accent)]"
          >
            {t("home")}
          </Link>
        </div>
      </header>
      <main id="main-content" className="mx-auto grid w-full max-w-4xl gap-6 px-5 py-12 sm:px-8">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display-title max-w-3xl">{title}</h1>
        <div className="prose-static grid gap-5 text-sm leading-7 text-[var(--text-2)] [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:uppercase [&_h2]:text-[var(--text)] [&_a]:text-[var(--accent)] [&_a]:underline">
          {children}
        </div>
      </main>
    </div>
  );
}
