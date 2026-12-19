"use client";

import { ArrowSquareOut } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { TrainingPlanItem, TrainingPlanItemStatus } from "@/lib/api/contracts";

export type TrainingItemAction = Extract<TrainingPlanItemStatus, "done" | "skipped">;

export function TrainingItemCard({
  item,
  pendingStatus,
  onUpdate,
  disabled = false,
}: {
  item: TrainingPlanItem;
  pendingStatus: TrainingItemAction | null;
  onUpdate: (itemId: string, status: TrainingItemAction) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("Training");
  const statusLabel: Record<TrainingPlanItemStatus, string> = {
    pending: t("items.pending"),
    done: t("items.done"),
    skipped: t("items.skipped"),
  };
  const pending = pendingStatus !== null;

  return (
    <li className="min-w-0">
      <article className="grid min-w-0 gap-4 border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="grid min-w-0 gap-1.5">
            <p
              dir="ltr"
              className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]"
            >
              {item.contestId} · {item.problemIndex}
            </p>
            <h3 className="min-w-0 break-words text-lg font-extrabold uppercase leading-tight tracking-[-0.02em]">
              <a
                href={`https://codeforces.com/contest/${item.contestId}/problem/${item.problemIndex}`}
                target="_blank" rel="noopener noreferrer"
                dir="ltr"
                aria-label={t("items.openProblem", { title: item.title })}
                className="inline-flex items-start gap-1.5 underline decoration-[var(--line-2)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
              >
                {item.title}
                <ArrowSquareOut size={16} weight="light" aria-hidden className="mt-0.5 shrink-0" />
              </a>
            </h3>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-2)]">
              <span dir="ltr">
                {item.rating === null
                  ? t("items.unrated")
                  : t("items.rating", { rating: item.rating })}
              </span>
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  dir="ltr"
                  className="border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <span className="shrink-0 border border-[var(--line-2)] px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
            {statusLabel[item.status]}
          </span>
        </div>

        <p className="border-t border-[var(--line)] pt-3 text-sm leading-6 text-[var(--text-2)]">
          {item.reason}
        </p>

        <div className="flex flex-wrap gap-2">
          <Button
            compact
            variant="secondary"
            aria-label={t("items.markDoneAria", { title: item.title })}
            disabled={disabled || pending || item.status === "done"}
            pending={pendingStatus === "done"}
            pendingLabel={t("items.markDonePending")}
            onClick={() => onUpdate(item.id, "done")}
          >
            {t("items.markDone")}
          </Button>
          <Button
            compact
            variant="ghost"
            aria-label={t("items.markSkippedAria", { title: item.title })}
            disabled={disabled || pending || item.status === "skipped"}
            pending={pendingStatus === "skipped"}
            pendingLabel={t("items.markSkippedPending")}
            onClick={() => onUpdate(item.id, "skipped")}
          >
            {t("items.markSkipped")}
          </Button>
        </div>
      </article>
    </li>
  );
}
