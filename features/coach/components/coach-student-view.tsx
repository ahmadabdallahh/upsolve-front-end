"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { WarningCircle } from "@phosphor-icons/react";
import { Button, buttonStyles } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { ApiError } from "@/lib/api/client";
import type { AnalysisStatus, PublicProfile } from "@/lib/api/contracts";
import { cn, errorMessage, formatDate } from "@/lib/utils";
import { formatSigned } from "@/features/report/helpers";
import { ForbiddenPanel } from "@/features/rbac/components/role-gate";
import { useCoachContestsQuery, useCoachStudentAnalysesQuery, useCoachStudentQuery } from "@/features/rbac/hooks";

const STATUS_BADGE: Record<AnalysisStatus, string> = {
  pending: "border-[var(--line-2)] text-[var(--text-2)]",
  processing: "border-[var(--accent)] text-[var(--accent)]",
  completed: "border-[var(--ok)] text-[var(--ok)]",
  failed: "border-[var(--danger)] text-[var(--danger)]",
  cancelled: "border-[var(--warn)] text-[var(--warn)]",
};

export function CoachStudentView({ studentId }: { studentId: string }) {
  const t = useTranslations("Coach.student");
  const [tab, setTab] = useState<"analyses" | "contests">("analyses");
  const query = useCoachStudentQuery(studentId);

  if (query.isPending) return <PageSkeleton label={t("loading")} />;
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 403) {
      return <ForbiddenPanel role="coach" />;
    }
    if (query.error instanceof ApiError && query.error.status === 404) {
      return (
        <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
          <div className="grid justify-items-start gap-4 border border-[var(--line-2)] bg-[var(--surface)] p-8" role="alert">
            <WarningCircle size={30} weight="light" className="text-[var(--accent)]" aria-hidden />
            <p className="eyebrow">{t("notFoundEyebrow")}</p>
            <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">{t("notFoundTitle")}</h1>
            <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">{t("notFoundDescription")}</p>
            <Link href="/coach" className={buttonStyles({ variant: "primary" })}>{t("backToStudents")}</Link>
          </div>
        </main>
      );
    }
    return (
      <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
        <ErrorState
          title={t("loadError")}
          description={errorMessage(query.error, t("loadErrorDescription"))}
          onRetry={() => void query.refetch()}
          pending={query.isFetching}
        />
      </main>
    );
  }
  const student = query.data?.student;
  if (!student) return <PageSkeleton label={t("loading")} />;

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/coach" className={buttonStyles({ variant: "secondary", compact: true })}>
          {t("backToStudents")}
        </Link>
      </div>
      <StudentProfileCard student={student} />
      <section className="grid gap-4">
        <div className="flex flex-wrap gap-2 border-b border-[var(--line-2)] pb-3" role="tablist" aria-label={t("tabsLabel")}>
          {(["analyses", "contests"] as const).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
              className={cn(
                "min-h-10 border px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] transition",
                tab === item
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                  : "border-[var(--line-2)] text-[var(--text-2)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
              )}
            >
              {t(`tabs.${item}`)}
            </button>
          ))}
        </div>
        {tab === "analyses" ? <StudentAnalyses studentId={studentId} /> : <StudentContests handle={student.codeforcesHandle} />}
      </section>
    </main>
  );
}

function StudentProfileCard({ student }: { student: PublicProfile }) {
  const t = useTranslations("Coach.student");
  const links = Object.entries(student.links ?? {}).filter(([, value]) => Boolean(value));
  return (
    <section className="panel-elevated grid gap-4 p-6" aria-label={t("profileLabel")}>
      <div className="flex flex-wrap items-start gap-4">
        {student.avatarUrl ? (
          <Image src={student.avatarUrl} alt="" width={72} height={72} unoptimized className="size-18 border border-[var(--line-2)] object-cover" />
        ) : (
          <div className="grid size-18 place-items-center border border-dashed border-[var(--line-2)] font-mono text-[10px] uppercase text-[var(--muted)]">
            {t("studentBadge")}
          </div>
        )}
        <div className="grid min-w-0 gap-1">
          <p className="eyebrow">{t("profileEyebrow")}</p>
          <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em]">{student.displayName || student.username}</h1>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-2)]" dir="ltr">@{student.username}</p>
          {student.codeforcesHandle ? (
            <p className="font-mono text-[11px] text-[var(--text-2)]">
              {t("codeforces")}: <span dir="ltr">{student.codeforcesHandle}</span>
            </p>
          ) : null}
        </div>
      </div>
      {student.bio ? <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)]">{student.bio}</p> : null}
      {links.length > 0 ? (
        <ul className="flex flex-wrap gap-2" role="list">
          {links.map(([label, href]) => (
            <li key={label}>
              <a href={href ?? undefined} target="_blank" rel="noreferrer" className="inline-flex border border-[var(--line-2)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]">
                {label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function StudentAnalyses({ studentId }: { studentId: string }) {
  const t = useTranslations("Coach.student");
  const tStatus = useTranslations("Report.statuses");
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useCoachStudentAnalysesQuery(studentId);
  const analyses = Array.from(
    new Map((data?.pages ?? []).flatMap((page) => page.analyses).map((item) => [item.id, item])).values(),
  );

  if (isPending) return <PageSkeleton label={t("loadingAnalyses")} />;
  if (isError) {
    return (
      <ErrorState
        title={t("analysesError")}
        description={errorMessage(error, t("loadErrorDescription"))}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );
  }
  if (analyses.length === 0) {
    return <EmptyState title={t("analysesEmptyTitle")} description={t("analysesEmptyDescription")} />;
  }
  return (
    <>
      <ul className="grid gap-3" role="list">
        {analyses.map((analysis) => (
          <li key={analysis.id} className="flex flex-col gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold">{analysis.codeforcesUsername}</h3>
                <span className={cn("inline-flex border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]", STATUS_BADGE[analysis.status])}>
                  {tStatus(analysis.status)}
                </span>
              </div>
              <time className="font-mono text-[11px] text-[var(--muted)]" dir="ltr" dateTime={analysis.createdAt}>{formatDate(analysis.createdAt)}</time>
            </div>
            <Link
              href={`/coach/students/${encodeURIComponent(studentId)}/analyses/${encodeURIComponent(analysis.id)}`}
              className={buttonStyles({ variant: "secondary", compact: true, className: "shrink-0" })}
            >
              {t("viewAnalysis")}
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid justify-items-start gap-3">
        {isFetchNextPageError ? <p role="alert" className="text-sm text-[var(--danger)]">{t("loadMoreError")}</p> : null}
        {hasNextPage ? (
          <Button variant="secondary" onClick={() => void fetchNextPage()} pending={isFetchingNextPage} pendingLabel={t("loadingMore")}>
            {t("loadMore")}
          </Button>
        ) : (
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("noMore")}</p>
        )}
      </div>
    </>
  );
}

function StudentContests({ handle }: { handle: string | null | undefined }) {
  const t = useTranslations("Coach.student");
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useCoachContestsQuery(handle);
  const contests = Array.from(
    new Map((data?.pages ?? []).flatMap((page) => page.contests).map((item) => [item.contestId, item])).values(),
  );

  if (!handle) {
    return <EmptyState title={t("contestsEmptyTitle")} description={t("contestsNoHandle")} />;
  }
  if (isPending) return <PageSkeleton label={t("loadingContests")} />;
  if (isError) {
    return (
      <ErrorState
        title={t("contestsError")}
        description={errorMessage(error, t("loadErrorDescription"))}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );
  }
  if (contests.length === 0) {
    return <EmptyState title={t("contestsEmptyTitle")} description={t("contestsEmptyDescription")} />;
  }
  return (
    <>
      <div className="overflow-x-auto border border-[var(--line)]">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead className="bg-[var(--surface-2)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-2)]">
            <tr>
              <th className="px-3 py-3">{t("colContest")}</th>
              <th className="px-3 py-3">{t("colDate")}</th>
              <th className="px-3 py-3">{t("colRating")}</th>
              <th className="px-3 py-3">{t("colRank")}</th>
              <th className="px-3 py-3">{t("colSolved")}</th>
              <th className="px-3 py-3">{t("colMissed")}</th>
            </tr>
          </thead>
          <tbody>
            {contests.map((contest) => (
              <tr key={contest.contestId} className="border-t border-[var(--line)]">
                <td className="px-3 py-3">
                  <p className="font-semibold">{contest.contestName}</p>
                  <p className="font-mono text-[11px] text-[var(--muted)]" dir="ltr">#{contest.contestId}</p>
                </td>
                <td className="px-3 py-3 whitespace-nowrap font-mono text-[11px] text-[var(--text-2)]">{formatDate(contest.date)}</td>
                <td className="px-3 py-3 whitespace-nowrap font-mono text-[12px]">
                  <span dir="ltr">{contest.ratingBefore} → {contest.ratingAfter}</span>{" "}
                  <span className={contest.ratingChange >= 0 ? "text-[var(--ok)]" : "text-[var(--danger)]"} dir="ltr">
                    {formatSigned(contest.ratingChange)}
                  </span>
                </td>
                <td className="px-3 py-3 font-mono text-[12px]" dir="ltr">{contest.rank ?? "—"}</td>
                <td className="px-3 py-3 font-mono text-[12px]" dir="ltr">{contest.solvedProblems}/{contest.attemptedProblems}</td>
                <td className="px-3 py-3 font-mono text-[12px]" dir="ltr">{contest.missedOpportunityCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid justify-items-start gap-3">
        {isFetchNextPageError ? <p role="alert" className="text-sm text-[var(--danger)]">{t("loadMoreError")}</p> : null}
        {hasNextPage ? (
          <Button variant="secondary" onClick={() => void fetchNextPage()} pending={isFetchingNextPage} pendingLabel={t("loadingMore")}>
            {t("loadMore")}
          </Button>
        ) : (
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("noMore")}</p>
        )}
      </div>
    </>
  );
}
