"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { useTrainingPlanQuery } from "@/features/training/hooks";
import { errorMessage } from "@/lib/utils";

function LoadingPanel({ label }: { label: string }) {
  return (
    <section
      role="status"
      aria-label={label}
      className="grid gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-5 sm:p-7"
    >
      <span className="sr-only">{label}</span>
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-7 w-2/3" />
      <Skeleton className="h-24 w-full" />
    </section>
  );
}

export function NextTrainingAction() {
  const t = useTranslations("Training.dashboard");
  const tItems = useTranslations("Training.items");
  const query = useTrainingPlanQuery();
  const sessionExpired = useSessionExpiredRedirect(query.error);

  if (query.isPending || sessionExpired) return <LoadingPanel label={t("loading")} />;

  if (query.isError) {
    return (
      <section aria-label={t("error")} className="grid gap-4">
        <ErrorState
          title={t("error")}
          description={errorMessage(query.error, t("error"))}
          onRetry={() => void query.refetch()}
          pending={query.isFetching}
        />
      </section>
    );
  }

  const { plan, stats } = query.data;

  if (!plan) {
    return (
      <section
        aria-labelledby="next-training-heading"
        className="grid justify-items-start gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-5 sm:p-7"
      >
        <p className="eyebrow">{t("eyebrow")}</p>
        <h2
          id="next-training-heading"
          className="text-xl font-extrabold uppercase leading-tight tracking-[-0.02em] sm:text-2xl"
        >
          {t("emptyTitle")}
        </h2>
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)]">{t("emptyDescription")}</p>
        <a href="#new-analysis-heading" className={buttonStyles({ compact: true })}>
          {t("emptyAction")}
        </a>
      </section>
    );
  }

  const pendingItem = plan.items.find((item) => item.status === "pending");
  const percent = Math.round(stats.completionRatio * 100);

  return (
    <section
      aria-labelledby="next-training-heading"
      className="grid gap-5 border border-[var(--line-2)] bg-[var(--surface)] p-5 sm:p-7"
    >
      <div className="grid gap-2">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h2
          id="next-training-heading"
          className="text-xl font-extrabold uppercase leading-tight tracking-[-0.02em] sm:text-2xl"
        >
          {pendingItem ? t("title") : t("completedTitle")}
        </h2>
        {pendingItem ? null : (
          <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)]">
            {t("completedDescription")}
          </p>
        )}
      </div>

      {pendingItem ? (
        <div className="grid gap-3 border border-[var(--line-2)] bg-[var(--bg)] p-4">
          <a
            href={`https://codeforces.com/contest/${pendingItem.contestId}/problem/${pendingItem.problemIndex}`}
            target="_blank"
            rel="noopener noreferrer"
            className="justify-self-start font-bold underline decoration-[var(--line-2)] underline-offset-4 transition hover:text-[var(--accent)]"
          >
            {pendingItem.title}
          </a>
          <p className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--text-2)]">
            <span>
              {pendingItem.contestId}
              {pendingItem.problemIndex}
            </span>
            <span>
              {pendingItem.rating != null
                ? tItems("rating", { rating: pendingItem.rating })
                : tItems("unrated")}
            </span>
          </p>
          <div className="grid gap-1">
            <p className="eyebrow">{t("reasonLabel")}</p>
            <p className="text-sm leading-6 text-[var(--text-2)]">{pendingItem.reason}</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--text-2)]">
          <span>{t("progress", { done: stats.doneItems, total: stats.totalItems })}</span>
          <span>{t("streak", { count: stats.weeklyStreak })}</span>
        </div>
        <div
          className="h-1.5 w-full overflow-hidden border border-[var(--line-2)] bg-[var(--surface-2)]"
          aria-hidden
        >
          <div className="h-full bg-[var(--accent)]" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div>
        <Link href="/training" className={buttonStyles({ variant: "secondary", compact: true })}>
          {t("openTraining")}
        </Link>
      </div>
    </section>
  );
}
