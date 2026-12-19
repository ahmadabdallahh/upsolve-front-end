"use client";

import { useTranslations } from "next-intl";
import type { TrainingHistoryEntry } from "@/lib/api/contracts";
import { formatDate } from "@/lib/utils";
import { formatWeekStart } from "../format";

export function TrainingHistory({
  history,
  locale,
}: {
  history: TrainingHistoryEntry[];
  locale: string;
}) {
  const t = useTranslations("Training");

  return (
    <section aria-labelledby="training-history-heading" className="grid gap-4">
      <div className="grid gap-2 border-b border-[var(--line-2)] pb-4">
        <p className="eyebrow">{t("history.eyebrow")}</p>
        <h2
          id="training-history-heading"
          className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl"
        >
          {t("history.title")}
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)]">
          {t("history.description")}
        </p>
      </div>

      {history.length === 0 ? (
        <p
          role="status"
          className="border border-[var(--line)] bg-[var(--surface)] p-5 text-sm text-[var(--text-2)]"
        >
          {t("history.empty")}
        </p>
      ) : (
        <ul
          aria-label={t("history.title")}
          className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {history.map((entry) => (
            <li
              key={entry.id}
              className="grid min-w-0 gap-2 border border-[var(--line)] bg-[var(--surface)] p-4"
            >
              <p className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text)]">
                {t("history.week", {
                  week: formatWeekStart(entry.weekStart, locale),
                })}
              </p>
              <p className="mono-number text-sm text-[var(--text-2)]">
                {t("history.doneOfTotal", { done: entry.doneItems, total: entry.totalItems })}
              </p>
              {entry.archivedAt ? (
                <p className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                  {t("history.archived", {
                    date: formatDate(entry.archivedAt, { dateStyle: "medium" }, locale),
                  })}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
