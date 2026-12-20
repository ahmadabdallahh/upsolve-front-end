"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import type { TrainingPlan } from "@/lib/api/contracts";
import { readOnboardingGoals, type OnboardingGoals } from "@/lib/onboarding";
import { formatDate } from "@/lib/utils";
import { formatWeekStart, isPlanWeekEnded } from "../format";
import type {
  useNextWeekTrainingPlanMutation,
  useRegenerateTrainingPlanMutation,
  useSyncTrainingPlanMutation,
} from "../hooks";
import { regenerateError, syncError, type ActionError } from "./training-errors";

type RegenerateMutation = ReturnType<typeof useRegenerateTrainingPlanMutation>;
type NextWeekMutation = ReturnType<typeof useNextWeekTrainingPlanMutation>;
type SyncMutation = ReturnType<typeof useSyncTrainingPlanMutation>;

export function TrainingPlanHeader({
  plan,
  locale,
  regenerate,
  nextWeek,
  sync,
  disabled = false,
}: {
  plan: TrainingPlan;
  locale: string;
  regenerate: RegenerateMutation;
  nextWeek: NextWeekMutation;
  sync: SyncMutation;
  disabled?: boolean;
}) {
  const t = useTranslations("Training");
  const [error, setError] = useState<ActionError | null>(null);
  const [syncFailure, setSyncFailure] = useState<string | null>(null);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [goals] = useState<OnboardingGoals | null>(() => readOnboardingGoals(plan.userId));
  const syncedPlanId = useRef<string | null>(null);

  useEffect(() => {
    if (syncedPlanId.current === plan.id) return;
    syncedPlanId.current = plan.id;
    setSyncFailure(null);
    sync.mutate(undefined, {
      onError: (cause) => setSyncFailure(syncError(cause, t)),
    });
  }, [plan.id, sync, t]);

  async function handleRegenerate() {
    setError(null);
    setConfirmRegenerate(false);
    try {
      await regenerate.mutateAsync();
    } catch (cause) {
      setError(regenerateError(cause, t));
    }
  }

  async function handleNextWeek() {
    setError(null);
    try {
      await nextWeek.mutateAsync();
    } catch (cause) {
      setError(regenerateError(cause, t));
    }
  }

  function handleSync() {
    if (sync.isPending) return;
    setSyncFailure(null);
    sync.mutate(undefined, {
      onError: (cause) => setSyncFailure(syncError(cause, t)),
    });
  }

  const summary = plan.summary.trim() || t("header.summaryFallback");
  const lastSyncedAt = plan.lastSyncedAt ?? null;
  const allDone = plan.items.length > 0 && plan.items.every((item) => item.status === "done");
  const weekEnded = isPlanWeekEnded(plan.weekStart);
  const showNextWeek = allDone || weekEnded;

  return (
    <section
      aria-labelledby="training-plan-heading"
      className="grid gap-5 border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid min-w-0 gap-2">
          <p className="eyebrow">
            {t("header.eyebrow", {
              week: formatWeekStart(plan.weekStart, locale),
            })}
          </p>
          <h2
            id="training-plan-heading"
            className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl"
          >
            {t("header.title")}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
            <span dir="ltr">{t("header.handle", { handle: plan.handle })}</span>
            {plan.analysisId ? (
              <Link
                href={`/reports/${plan.analysisId}`}
                className="text-[var(--accent)] underline underline-offset-4 hover:text-[var(--text)]"
              >
                {t("header.sourceReport")}
              </Link>
            ) : null}
            <span className={sync.isPending ? "text-[var(--accent)]" : undefined}>
              {lastSyncedAt
                ? t("header.lastSynced", {
                    date: formatDate(
                      lastSyncedAt,
                      { dateStyle: "medium", timeStyle: "short" },
                      locale,
                    ),
                  })
                : t("header.notSynced")}
            </span>
            {goals ? (
              <span data-testid="onboarding-goal">
                {t("header.goal", {
                  current: goals.currentRating || "—",
                  target: goals.targetRating || "—",
                  weekly: goals.weeklyBudget || "—",
                })}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            compact
            disabled={disabled}
            pending={sync.isPending}
            pendingLabel={t("header.syncing")}
            onClick={handleSync}
          >
            {t("header.syncNow")}
          </Button>
          {confirmRegenerate ? (
            <>
              <Button
                variant="danger"
                compact
                disabled={disabled}
                pending={regenerate.isPending}
                pendingLabel={t("header.regenerating")}
                onClick={() => void handleRegenerate()}
              >
                {t("header.confirmRegenerate")}
              </Button>
              <Button compact variant="ghost" onClick={() => setConfirmRegenerate(false)}>
                {t("header.cancel")}
              </Button>
            </>
          ) : (
            <Button
              variant="secondary"
              compact
              disabled={disabled}
              pending={regenerate.isPending}
              pendingLabel={t("header.regenerating")}
              onClick={() => setConfirmRegenerate(true)}
            >
              {t("header.regenerate")}
            </Button>
          )}
        </div>
      </div>

      <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)]">{summary}</p>

      {syncFailure ? (
        <div
          role="alert"
          className="grid gap-2 border border-[var(--danger)] bg-[var(--surface)] p-3 text-sm"
        >
          <p className="font-semibold text-[var(--danger)]">{t("errors.syncTitle")}</p>
          <p className="text-[var(--text-2)]">{syncFailure}</p>
          <div>
            <Button
              variant="secondary"
              compact
              disabled={disabled}
              pending={sync.isPending}
              pendingLabel={t("header.syncing")}
              onClick={handleSync}
            >
              {t("header.retrySync")}
            </Button>
          </div>
        </div>
      ) : null}

      {showNextWeek ? (
        <div className="grid gap-3 border border-[var(--accent)] bg-[var(--surface-2)] p-4">
          <div className="grid gap-1">
            <p className="eyebrow">{t("header.nextWeekEyebrow")}</p>
            <p className="text-sm font-semibold text-[var(--text)]">
              {allDone ? t("header.completedTitle") : t("header.weekEndedTitle")}
            </p>
            <p className="text-sm leading-6 text-[var(--text-2)]">
              {allDone ? t("header.completedBody") : t("header.weekEndedBody")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              compact
              disabled={disabled}
              pending={nextWeek.isPending}
              pendingLabel={t("header.startingNextWeek")}
              onClick={() => void handleNextWeek()}
            >
              {t("header.nextWeek")}
            </Button>
            <Link
              href="/dashboard"
              className={buttonStyles({ compact: true, variant: "secondary" })}
            >
              {t("header.reanalyze")}
            </Link>
            {plan.analysisId ? (
              <Link
                href={`/compare?baseId=${encodeURIComponent(plan.analysisId)}`}
                className={buttonStyles({ compact: true, variant: "secondary" })}
              >
                {t("header.compareWeek")}
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="grid gap-1 border border-[var(--danger)] bg-[var(--surface)] p-3 text-sm"
        >
          {error.title ? <p className="font-semibold text-[var(--danger)]">{error.title}</p> : null}
          <p className="text-[var(--text-2)]">{error.description}</p>
        </div>
      ) : null}
    </section>
  );
}
