"use client";

import { useTranslations } from "next-intl";
import type { TrainingStats } from "@/lib/api/contracts";

export function TrainingProgress({ stats }: { stats: TrainingStats }) {
  const t = useTranslations("Training");
  const percent = Math.round(stats.completionRatio * 100);
  const statClass = "grid min-w-0 gap-1 border border-[var(--line)] bg-[var(--surface)] p-3";
  const dtClass = "font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]";
  const ddClass = "mono-number text-lg font-bold text-[var(--text)]";

  return (
    <section
      aria-labelledby="training-progress-heading"
      className="grid gap-4 border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="training-progress-heading" className="eyebrow text-[var(--text)]">
          {t("progress.label")}
        </h2>
        <p className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
          {t("progress.doneOfTotal", { done: stats.doneItems, total: stats.totalItems })} ·{" "}
          {t("progress.percent", { percent })}
        </p>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={t("progress.ratioLabel")}
        className="h-3 w-full overflow-hidden border border-[var(--line-2)] bg-[var(--bg)]"
      >
        <div className="h-full bg-[var(--accent)]" style={{ width: `${percent}%` }} />
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className={statClass}>
          <dt className={dtClass}>{t("progress.completed")}</dt>
          <dd className={ddClass}>{stats.doneItems}</dd>
        </div>
        <div className={statClass}>
          <dt className={dtClass}>{t("progress.streak")}</dt>
          <dd className={ddClass}>{t("progress.streakValue", { count: stats.weeklyStreak })}</dd>
        </div>
        <div className={statClass}>
          <dt className={dtClass}>{t("progress.pending")}</dt>
          <dd className={ddClass}>{stats.pendingItems}</dd>
        </div>
        <div className={statClass}>
          <dt className={dtClass}>{t("progress.skipped")}</dt>
          <dd className={ddClass}>{stats.skippedItems}</dd>
        </div>
      </dl>
    </section>
  );
}
