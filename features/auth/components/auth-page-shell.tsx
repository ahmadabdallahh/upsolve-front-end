"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthPageShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="ups-auth-page">
      <header className="border-b border-[var(--line-2)] bg-[var(--bg)]">
        <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center gap-4 px-5 sm:px-8">
          <Logo />
          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/"
              className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
            >
              Back to home
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main-content" className="ups-auth-page-main">
        <aside className="ups-auth-page-aside">
          <p className="eyebrow inline-flex items-center gap-2.5">
            <span className="inline-block size-2.5 bg-[var(--accent)]" aria-hidden />
            {eyebrow}
          </p>
          <h1>{title}</h1>
          <p>{description}</p>
          <div className="ups-auth-page-meta" aria-hidden>
            <span>
              Tracked — <b>Codeforces history, topics, difficulty</b>
            </span>
            <span>
              Output — <b>Evidence-backed coaching</b>
            </span>
          </div>
        </aside>
        <section className="ups-auth-card ups-auth-bar justify-self-center" aria-label={eyebrow}>
          <div className="ups-auth-core">{children}</div>
        </section>
      </main>
    </div>
  );
}
