"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { track } from "@/lib/analytics";
import {
  useNextWeekTrainingPlanMutation,
  useRegenerateTrainingPlanMutation,
  useSyncTrainingPlanMutation,
  useTrainingPlanQuery,
  useUpdateTrainingItemMutation,
} from "../hooks";
import { loadErrorDescription, regenerateError } from "./training-errors";
import { TrainingHistory } from "./training-history";
import { TrainingItems } from "./training-items";
import { TrainingPlanHeader } from "./training-plan-header";
import { TrainingProgress } from "./training-progress";

export function TrainingView() {
  const t = useTranslations("Training");
  const locale = useLocale();
  const query = useTrainingPlanQuery();
  const regenerate = useRegenerateTrainingPlanMutation();
  const nextWeek = useNextWeekTrainingPlanMutation();
  const sync = useSyncTrainingPlanMutation();
  const updateItem = useUpdateTrainingItemMutation();
  const sessionExpired = useSessionExpiredRedirect(query.error);
  const mutationPending =
    regenerate.isPending || nextWeek.isPending || sync.isPending || updateItem.isPending;

  const plan = query.data?.plan ?? null;
  const completedPlanId = useRef<string | null>(null);
  useEffect(() => {
    if (!plan || plan.items.length === 0) return;
    const done = plan.items.every((item) => item.status === "done");
    if (!done || completedPlanId.current === plan.id) return;
    completedPlanId.current = plan.id;
    track("plan_completed", { planId: plan.id });
  }, [plan]);

  if (query.isPending) return <PageSkeleton label={t("loading")} />;

  if (query.isError) {
    if (sessionExpired) return <PageSkeleton label={t("loading")} />;
    return (
      <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
        <h1 className="sr-only">
          {t("titleBefore")}
          {t("titleAccent")}
        </h1>
        <ErrorState
          title={t("errors.loadTitle")}
          description={loadErrorDescription(query.error, t)}
          onRetry={() => void query.refetch()}
          pending={query.isFetching}
        />
      </main>
    );
  }

  const data = query.data;
  if (!data) return <PageSkeleton label={t("loading")} />;

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-10 sm:px-8 sm:py-14"
    >
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          {t("eyebrow")}
        </p>
        <h1 className="display-title max-w-4xl">
          {t("titleBefore")}
          <span className="text-[var(--accent)]">{t("titleAccent")}</span>
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)] sm:text-base">
          {t("description")}
        </p>
      </header>

      {data.plan === null ? (
        <>
          <EmptyState
            title={t("empty.title")}
            description={t("empty.description")}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Link href="/dashboard" className={buttonStyles({ compact: true })}>
                  {t("empty.action")}
                </Link>
                <button
                  type="button"
                  className={buttonStyles({ compact: true, variant: "secondary" })}
                  disabled={mutationPending}
                  aria-busy={regenerate.isPending || undefined}
                  onClick={() => {
                    void regenerate.mutateAsync().catch((cause: unknown) => {
                      toast.error(regenerateError(cause, t).description);
                    });
                  }}
                >
                  {t("empty.generate")}
                </button>
              </div>
            }
          />
          <TrainingHistory history={data.history} locale={locale} />
        </>
      ) : (
        <>
          <TrainingPlanHeader
            plan={data.plan}
            locale={locale}
            regenerate={regenerate}
            nextWeek={nextWeek}
            sync={sync}
            disabled={mutationPending}
          />
          <TrainingProgress stats={data.stats} />
          <TrainingItems
            plan={data.plan}
            stats={data.stats}
            updateItem={updateItem}
            disabled={mutationPending}
            onRegenerate={() => regenerate.mutate()}
          />
          <TrainingHistory history={data.history} locale={locale} />
        </>
      )}
    </main>
  );
}
