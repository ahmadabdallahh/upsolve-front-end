"use client";

import { ArrowSquareOut } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { recordFeedback } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import type {
  TrainingPlanItem,
  TrainingPlanItemStatus,
  TrainingItemOrigin,
} from "@/lib/api/contracts";

export type TrainingItemAction = TrainingPlanItemStatus;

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
  const originLabel: Record<TrainingItemOrigin, string> = {
    missed_contest: t("items.origin.missed_contest"),
    attempted_unsolved: t("items.origin.attempted_unsolved"),
    weak_tag: t("items.origin.weak_tag"),
  };
  const pending = pendingStatus !== null;
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <li className="min-w-0">
      <article className="grid min-w-0 gap-4 border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="grid min-w-0 gap-1.5">
            <p
              dir="ltr"
              className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]"
            >
              {item.contestId} · {item.problemIndex}
            </p>
            <h3
              className="min-w-0 break-words text-lg font-extrabold leading-tight tracking-[-0.02em]"
              dir="auto"
            >
              <a
                href={`https://codeforces.com/contest/${item.contestId}/problem/${item.problemIndex}`}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                aria-label={t("items.openProblem", { title: item.title })}
                className="inline-flex items-start gap-1.5 underline decoration-[var(--line-2)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)]"
              >
                {item.title}
                <ArrowSquareOut
                  size={16}
                  weight="light"
                  aria-hidden
                  className="mt-0.5 shrink-0 rtl:-scale-x-100"
                />
              </a>
            </h3>
            <div className="flex flex-wrap items-center gap-2 font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--text-2)]">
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
          <span className="shrink-0 border border-[var(--line-2)] px-2 py-1 font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
            {statusLabel[item.status]}
          </span>
        </div>

        <div className="grid gap-1.5 border-t border-[var(--line)] pt-3">
          <p className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--accent)]">
            {originLabel[item.origin]}
          </p>
          <p className="text-sm leading-6 text-[var(--text-2)]">{item.reason}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
            {t("items.feedbackQuestion")}
          </span>
          {feedback ? (
            <span role="status" className="text-xs text-[var(--ok)]">
              {t("items.feedbackThanks")}
            </span>
          ) : (
            ["easy", "hard", "irrelevant"].map((value) => (
              <button
                key={value}
                type="button"
                className="min-h-control border border-[var(--line)] px-2 font-mono text-label uppercase"
                onClick={() => {
                  recordFeedback("training_item_feedback", value, item.id);
                  setFeedback(value);
                }}
              >
                {t(`items.feedback_${value}`)}
              </button>
            ))
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {item.status === "skipped" ? (
            <Button
              compact
              variant="secondary"
              pending={pendingStatus === "pending"}
              pendingLabel={t("items.restoring")}
              disabled={disabled || pending}
              onClick={() => onUpdate(item.id, "pending")}
            >
              {t("items.restore")}
            </Button>
          ) : (
            <>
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
                disabled={disabled || pending}
                pending={pendingStatus === "skipped"}
                pendingLabel={t("items.markSkippedPending")}
                onClick={() => onUpdate(item.id, "skipped")}
              >
                {t("items.markSkipped")}
              </Button>
            </>
          )}
        </div>
      </article>
    </li>
  );
}
