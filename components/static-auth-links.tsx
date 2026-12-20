"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { sessionState, useSessionQuery } from "@/features/auth/hooks";
import { SessionCtaPending } from "@/components/session-cta-pending";
import { buttonStyles } from "@/components/ui/button-styles";

const LINK_CLASS =
  "inline-flex min-h-control items-center font-mono text-label uppercase tracking-label text-[var(--text-2)] hover:text-[var(--accent)]";

export function StaticAuthLinks() {
  const session = useSessionQuery();
  const tFooter = useTranslations("Landing.footer");
  const tHeader = useTranslations("LandingHeader");
  const tApp = useTranslations("AppHeader");

  const state = sessionState(session);
  if (state === "pending") return <SessionCtaPending className="h-9 w-24" />;

  // Never treat a pending or failed session as logged in.
  if (state === "signedIn") {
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
