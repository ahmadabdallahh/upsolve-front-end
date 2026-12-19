"use client";

import Link from "next/link";
import { Lightning } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  const t = useTranslations("Logo");

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-control items-center gap-3 font-mono text-sm font-semibold uppercase tracking-[0.12em]",
        className,
      )}
      aria-label={t("home")}
    >
      <span
        className="grid size-9 place-items-center bg-[var(--accent)] text-[var(--on-accent)]"
        aria-hidden
      >
        <Lightning size={16} weight="light" />
      </span>
      Upsolve
    </Link>
  );
}
