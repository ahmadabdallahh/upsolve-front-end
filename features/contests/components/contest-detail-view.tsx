"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/state-panel";
import { buttonStyles } from "@/components/ui/button";
import type { ContestDetail, ContestMissedOpportunity, ContestProblem } from "@/lib/api/contracts";
import { formatDate, formatDuration, formatPercent } from "@/lib/utils";
import { formatSigned } from "@/features/report/helpers";
import { PriorityBadge, ProblemStatusBadge, WindowSourceBadge } from "./contest-badges";
import { ContestErrorState } from "./contest-error-state";
import { useContestQuery, useSessionExpiredRedirect } from "../hooks";

export function ContestDetailView({
  contestId,
  handleParam,
}: {
  contestId: string;
  handleParam?: string;
}) {
  const t = useTranslations("Contests");
  const normalizedHandle = handleParam?.trim() || undefined;
  const query = useContestQuery(contestId, normalizedHandle);
  const sessionExpired = useSessionExpiredRedirect(query.error);
  const backHref = normalizedHandle
    ? `/contests?handle=${encodeURIComponent(normalizedHandle)}`
    : "/contests";

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-10 sm:px-8 sm:py-14"
    >
      <div>
        <Link href={backHref} className={buttonStyles({ variant: "secondary", compact: true })}>
          {t("detail.backToContests")}
        </Link>
      </div>

      {query.isPending ? (
        <PageSkeleton label={t("detail.loading")} embedded />
      ) : query.isError ? (
        sessionExpired ? (
          <PageSkeleton label={t("detail.loading")} embedded />
        ) : (
          <ContestErrorState
            error={query.error}
            onRetry={() => void query.refetch()}
            pending={query.isFetching}
          />
        )
      ) : query.data ? (
        <ContestDetailContent handle={query.data.handle} contest={query.data.contest} />
      ) : (
        <PageSkeleton label={t("detail.loading")} embedded />
      )}
    </main>
  );
}

function ContestDetailContent({ handle, contest }: { handle: string; contest: ContestDetail }) {
  const t = useTranslations("Contests.detail");
  const locale = useLocale();
  const summary = contest.summary;

  return (
    <div className="grid gap-10">
      <header className="grid gap-0 border border-[var(--line-2)] bg-[var(--surface)] shadow-card">
        <div className="grid gap-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow flex items-center gap-2">
              <span className="inline-block size-2.5 bg-[var(--accent)]" aria-hidden />
              {t("eyebrow")}
            </p>
            <WindowSourceBadge source={contest.windowSource} />
          </div>
          <div className="grid gap-2">
            <h1 className="text-[clamp(32px,5vw,56px)] font-extrabold uppercase leading-[0.94] tracking-[-0.045em] [overflow-wrap:anywhere]">
              {contest.contestName}
            </h1>
            <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--text-2)]">
              <span dir="ltr">#{contest.contestId}</span> ·{" "}
              {formatDate(contest.date, undefined, locale)} · {t("handleLabel")}{" "}
              <span className="text-[var(--text)]" dir="ltr">
                {handle}
              </span>
            </p>
          </div>
          {contest.windowSource === "rating_update_cutoff" ? (
            <p
              role="note"
              className="border border-[var(--warn)] bg-[color-mix(in_srgb,var(--warn)_10%,transparent)] p-3 text-xs leading-5 text-[var(--text-2)]"
            >
              {t("cutoffNote")}
            </p>
          ) : null}
        </div>
        <dl className="grid grid-cols-2 gap-0 border-t border-[var(--line-2)] bg-[var(--surface)] sm:grid-cols-3 lg:grid-cols-6">
          <DetailStat
            label={t("stats.rating")}
            value={
              <span dir="ltr">
                {contest.ratingBefore} → {contest.ratingAfter}
              </span>
            }
          />
          <DetailStat
            label={t("stats.ratingChange")}
            value={
              <span
                className={
                  contest.ratingChange > 0
                    ? "text-[var(--ok)]"
                    : contest.ratingChange < 0
                      ? "text-[var(--danger)]"
                      : "text-[var(--muted)]"
                }
                dir="ltr"
              >
                {formatSigned(contest.ratingChange)}
              </span>
            }
          />
          <DetailStat label={t("stats.rank")} value={contest.rank ?? "—"} />
          <DetailStat
            label={t("stats.startAt")}
            value={formatDate(contest.startAt, undefined, locale)}
          />
          <DetailStat label={t("stats.duration")} value={formatDuration(contest.durationSeconds)} />
          <DetailStat label={t("stats.attempted")} value={summary.attemptedProblems} />
        </dl>
      </header>

      <section aria-labelledby="contest-summary-heading" className="grid gap-4">
        <SectionHeading
          id="contest-summary-heading"
          eyebrow={t("summaryEyebrow")}
          title={t("summaryTitle")}
          description={t("summaryDescription")}
        />
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            label={t("stats.solved")}
            value={`${summary.solvedProblems}/${summary.attemptedProblems}`}
          />
          <SummaryCard label={t("stats.missed")} value={summary.missedOpportunityCount} />
          <SummaryCard label={t("stats.upsolved")} value={summary.upsolvedProblems} />
          <SummaryCard label={t("stats.stillUnsolved")} value={summary.stillUnsolvedProblems} />
          <SummaryCard label={t("stats.highPriority")} value={summary.highPriorityMissedCount} />
          <SummaryCard
            label={t("stats.mediumPriority")}
            value={summary.mediumPriorityMissedCount}
          />
          <SummaryCard label={t("stats.submissions")} value={summary.submissionCount} />
          <SummaryCard label={t("stats.failedSubmissions")} value={summary.failedSubmissionCount} />
          <SummaryCard
            label={t("stats.acceptanceRate")}
            value={formatPercent(summary.acceptanceRate)}
          />
          <SummaryCard label={t("stats.solveRate")} value={formatPercent(summary.solveRate)} />
          <SummaryCard
            label={t("stats.avgSolveDuration")}
            value={formatDuration(summary.averageSolveDurationSeconds)}
          />
          <SummaryCard
            label={t("stats.medianSolveDuration")}
            value={formatDuration(summary.medianSolveDurationSeconds)}
          />
        </dl>
      </section>

      <section aria-labelledby="missed-opportunities-heading" className="grid gap-4">
        <SectionHeading
          id="missed-opportunities-heading"
          eyebrow={t("missedEyebrow")}
          title={t("missedTitle")}
          description={t("missedDescription")}
        />
        {contest.missedOpportunities.length === 0 ? (
          <EmptyState title={t("missedEmptyTitle")} description={t("missedEmptyDescription")} />
        ) : (
          <MissedOpportunitiesTable opportunities={contest.missedOpportunities} />
        )}
      </section>

      <section aria-labelledby="contest-problems-heading" className="grid gap-4">
        <SectionHeading
          id="contest-problems-heading"
          eyebrow={t("problemsEyebrow")}
          title={t("problemsTitle")}
          description={t("problemsDescription")}
        />
        {contest.problems.length === 0 ? (
          <EmptyState title={t("problemsEmptyTitle")} description={t("problemsEmptyDescription")} />
        ) : (
          <ProblemsTable problems={contest.problems} />
        )}
      </section>
    </div>
  );
}

function SectionHeading({
  id,
  eyebrow,
  title,
  description,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="grid gap-2 border-b border-[var(--line-2)] pb-4">
      <p className="eyebrow">{eyebrow}</p>
      <h2
        id={id}
        className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl"
      >
        {title}
      </h2>
      <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)]">{description}</p>
    </div>
  );
}

function DetailStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-e border-[var(--line)] p-4">
      <dt className="font-mono text-label-strong uppercase tracking-[0.12em] text-[var(--muted)]">
        {label}
      </dt>
      <dd className="mono-number text-lg font-extrabold tracking-[-0.03em]">{value}</dd>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-1 border border-[var(--line)] bg-[var(--surface)] p-4">
      <dt className="font-mono text-label-strong uppercase tracking-[0.12em] text-[var(--muted)]">
        {label}
      </dt>
      <dd className="mono-number text-xl font-extrabold tracking-[-0.03em]">{value}</dd>
    </div>
  );
}

function MissedOpportunitiesTable({
  opportunities,
}: {
  opportunities: ContestMissedOpportunity[];
}) {
  const t = useTranslations("Contests.detail");
  const locale = useLocale();
  return (
    <div
      role="region"
      tabIndex={0}
      aria-label={t("missedTableLabel")}
      className="overflow-x-auto border border-[var(--line)]"
    >
      <table className="w-full min-w-[860px] border-collapse text-start text-sm">
        <thead className="bg-[var(--surface-2)] font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--text-2)]">
          <tr>
            <th scope="col" className="px-3 py-3">
              {t("colPriority")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colProblem")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colRating")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colTags")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colWrongAttempts")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colUpsolved")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colFirstAttempt")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colLastAttempt")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colFirstAccepted")}
            </th>
          </tr>
        </thead>
        <tbody>
          {opportunities.map((opportunity) => (
            <tr
              key={opportunity.problemIdentity}
              className="border-t border-[var(--line)] align-top"
            >
              <td className="px-3 py-3">
                <PriorityBadge priority={opportunity.priority} />
              </td>
              <td className="px-3 py-3">
                <p className="font-mono text-xs font-semibold" dir="ltr">
                  {opportunity.problemIndex}
                </p>
                <p className="font-mono text-label-strong text-[var(--muted)]" dir="ltr">
                  {opportunity.problemIdentity}
                </p>
              </td>
              <td className="px-3 py-3 font-mono text-label-strong" dir="ltr">
                {opportunity.rating ?? "—"}
              </td>
              <td className="px-3 py-3 text-xs text-[var(--text-2)]">
                {opportunity.tags.join(", ") || "—"}
              </td>
              <td className="px-3 py-3 font-mono text-label-strong" dir="ltr">
                {opportunity.wrongAttempts}
              </td>
              <td className="px-3 py-3 text-xs">{opportunity.upsolved ? t("yes") : t("no")}</td>
              <td className="px-3 py-3 font-mono text-label-strong text-[var(--text-2)]">
                {formatDate(opportunity.firstAttemptAt, undefined, locale)}
              </td>
              <td className="px-3 py-3 font-mono text-label-strong text-[var(--text-2)]">
                {formatDate(opportunity.lastAttemptAt, undefined, locale)}
              </td>
              <td className="px-3 py-3 font-mono text-label-strong text-[var(--text-2)]">
                {formatDate(opportunity.firstAcceptedAt, undefined, locale)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProblemsTable({ problems }: { problems: ContestProblem[] }) {
  const t = useTranslations("Contests.detail");
  const locale = useLocale();
  return (
    <div
      role="region"
      tabIndex={0}
      aria-label={t("problemsTableLabel")}
      className="overflow-x-auto border border-[var(--line)]"
    >
      <table className="w-full min-w-[1320px] border-collapse text-start text-sm">
        <thead className="bg-[var(--surface-2)] font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--text-2)]">
          <tr>
            <th scope="col" className="px-3 py-3">
              {t("colProblem")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colRating")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colTags")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colStatus")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colInContest")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colMissed")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colPriority")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colWrongAttempts")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colVerdicts")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colFirstAttempt")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colLastAttempt")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colFirstAccepted")}
            </th>
            <th scope="col" className="px-3 py-3">
              {t("colSolveDuration")}
            </th>
          </tr>
        </thead>
        <tbody>
          {problems.map((problem) => (
            <tr key={problem.problemIdentity} className="border-t border-[var(--line)] align-top">
              <td className="px-3 py-3">
                <p className="font-mono text-xs font-semibold" dir="ltr">
                  {problem.problemIndex}
                </p>
                <p className="font-mono text-label-strong text-[var(--muted)]" dir="ltr">
                  {problem.problemIdentity}
                </p>
              </td>
              <td className="px-3 py-3 font-mono text-label-strong" dir="ltr">
                {problem.rating ?? "—"}
              </td>
              <td className="px-3 py-3 text-xs text-[var(--text-2)]">
                {problem.tags.join(", ") || "—"}
              </td>
              <td className="px-3 py-3">
                <ProblemStatusBadge status={problem.status} />
              </td>
              <td className="px-3 py-3 text-xs">
                {problem.attemptedInContest ? t("attempted") : "—"}
                {problem.solvedInContest ? ` · ${t("solvedInContest")}` : ""}
              </td>
              <td className="px-3 py-3 text-xs">
                {problem.missedOpportunity ? t("yes") : t("no")}
              </td>
              <td className="px-3 py-3">
                <PriorityBadge priority={problem.priority} />
              </td>
              <td className="px-3 py-3 font-mono text-label-strong" dir="ltr">
                {problem.wrongAttempts}
              </td>
              <td className="px-3 py-3 font-mono text-label-strong" dir="ltr">
                {t("verdictAccepted")} {problem.verdictCounts.accepted} / {t("verdictFailed")}{" "}
                {problem.verdictCounts.failed} / {t("verdictUnjudged")}{" "}
                {problem.verdictCounts.unjudged}
              </td>
              <td className="px-3 py-3 font-mono text-label-strong text-[var(--text-2)]">
                {formatDate(problem.firstAttemptAt, undefined, locale)}
              </td>
              <td className="px-3 py-3 font-mono text-label-strong text-[var(--text-2)]">
                {formatDate(problem.lastAttemptAt, undefined, locale)}
              </td>
              <td className="px-3 py-3 font-mono text-label-strong text-[var(--text-2)]">
                {formatDate(problem.firstAcceptedAt, undefined, locale)}
              </td>
              <td className="px-3 py-3 font-mono text-label-strong text-[var(--text-2)]">
                {formatDuration(problem.solveDurationSeconds)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
