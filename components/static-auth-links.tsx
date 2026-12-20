"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useSessionQuery } from "@/features/auth/hooks";
import { buttonStyles } from "@/components/ui/button-styles";

const LINK_CLASS =
  "inline-flex min-h-control items-center font-mono text-label uppercase tracking-label text-[var(--text-2)] hover:text-[var(--accent)]";

export function StaticAuthLinks() {
  const session = useSessionQuery();
  const tFooter = useTranslations("Landing.footer");
  const tHeader = useTranslations("LandingHeader");
  const tApp = useTranslations("AppHeader");

  if (session.isPending) {
    return <span aria-hidden className="inline-block h-9 w-24 animate-pulse bg-[var(--elev)]" />;
  }

  // Never treat a pending or 401 session as logged in.
  if (session.data) {
    return (
      <Link href="/dashboard" className={buttonStyles({ compact: true })}>
        {tApp("dashboard")}
      </Link>
    );
  }

  return (
    <>
      <Link href="/login" className={LINK_CLASS}>
        {tFooter("login")}
      </Link>
      <Link href="/signup" className={buttonStyles({ compact: true })}>
        {tHeader("signup")}
      </Link>
    </>
  );
}
