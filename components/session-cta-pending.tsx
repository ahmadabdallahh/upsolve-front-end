"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** Stable, non-clickable space held while the auth state is unresolved. */
export function SessionCtaPending({ className }: { className?: string }) {
  const t = useTranslations("Common");
  return (
    <span
      role="status"
      className={cn(
        "pointer-events-none inline-flex h-control w-36 animate-pulse bg-[var(--elev)] align-middle",
        className,
      )}
    >
      <span className="sr-only">{t("checkingSession")}</span>
    </span>
  );
}
