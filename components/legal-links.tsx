"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function LegalLinks({ className }: { className?: string }) {
  const t = useTranslations("Common.legal");
  const linkClass = "underline underline-offset-2 hover:text-[var(--accent)]";
  return (
    <nav
      aria-label={t("label")}
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-label uppercase tracking-[0.06em] text-[var(--muted)]",
        className,
      )}
    >
      <Link href="/privacy" className={linkClass}>
        {t("privacy")}
      </Link>
      <Link href="/terms" className={linkClass}>
        {t("terms")}
      </Link>
      <Link href="/about" className={linkClass}>
        {t("about")}
      </Link>
      <Link href="/support" className={linkClass}>
        {t("support")}
      </Link>
    </nav>
  );
}
