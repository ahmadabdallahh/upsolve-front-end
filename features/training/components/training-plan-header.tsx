"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { TrainingPlan } from "@/lib/api/contracts";
import { formatWeekStart } from "../format";
import type { useRegenerateTrainingPlanMutation } from "../hooks";
import { regenerateError, type ActionError } from "./training-errors";

type RegenerateMutation = ReturnType<typeof useRegenerateTrainingPlanMutation>;

export function TrainingPlanHeader({
  plan,
  locale,
  regenerate,
}: {
  plan: TrainingPlan;
  locale: string;
  regenerate: RegenerateMutation;
}) {
  const t = useTranslations("Training");
  const [error, setError] = useState<ActionError | null>(null);

  async function handleRegenerate() {
    setError(null);
    try {
      await regenerate.mutateAsync();
    } catch (cause) {
      setError(regenerateError(cause, t));
    }
  }

  const summary = plan.summary.trim() || t("header.summaryFallback");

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
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">
            <span dir="ltr">{t("header.handle", { handle: plan.handle })}</span>
            {plan.analysisId ? (
              <Link
                href={`/reports/${plan.analysisId}`}
                className="text-[var(--accent)] underline underline-offset-4 hover:text-[var(--text)]"
              >
                {t("header.sourceReport")}
              </Link>
            ) : null}
          </div>
        </div>
        <Button
          variant="secondary"
          compact
          pending={regenerate.isPending}
          pendingLabel={t("header.regenerating")}
          onClick={() => void handleRegenerate()}
        >
          {t("header.regenerate")}
        </Button>
      </div>

      <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)]">{summary}</p>

      {error ? (
        <div role="alert" className="grid gap-1 border border-[var(--danger)] bg-[var(--surface)] p-3 text-sm">
          {error.title ? <p className="font-semibold text-[var(--danger)]">{error.title}</p> : null}
          <p className="text-[var(--text-2)]">{error.description}</p>
        </div>
      ) : null}
    </section>
  );
}
