"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { formatDate } from "@/lib/utils";
import { useAiUsageQuery } from "../hooks";

export function AiQuotaNotice() {
  const t = useTranslations("Ai.quota");
  const query = useAiUsageQuery();

  if (query.isPending) {
    return (
      <p role="status" className="text-xs leading-5 text-[var(--muted)]">
        {t("loading")}
      </p>
    );
  }
  if (query.isError || !query.data) {
    return (
      <p role="status" className="text-xs leading-5 text-[var(--muted)]">
        {t("unavailable")}
      </p>
    );
  }
  const usage = query.data;
  return (
    <section
      aria-label={t("label")}
      className="grid gap-1.5 border border-[var(--line-2)] bg-[var(--surface-2)] p-3 text-xs leading-5 text-[var(--text-2)]"
    >
      <p className="font-mono text-label-strong font-semibold uppercase tracking-[0.08em] text-[var(--text)]">
        {t("remaining", {
          remaining: usage.remaining,
          limit: usage.limit,
          used: usage.used,
        })}
      </p>
      <p>
        {t("reset", {
          date: formatDate(usage.resetAt, {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "UTC",
          }),
        })}
      </p>
      <p>
        {t("byok", { remaining: usage.remaining, limit: usage.limit })}{" "}
        <Link href="/settings?tab=ai" className="text-[var(--accent)] underline underline-offset-2">
          {t("addKey")}
        </Link>{" "}
        ·{" "}
        <Link href="/help#pricing" className="text-[var(--accent)] underline underline-offset-2">
          {t("pricing")}
        </Link>
      </p>
    </section>
  );
}
