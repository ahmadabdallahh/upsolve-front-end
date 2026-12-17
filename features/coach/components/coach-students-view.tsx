"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button, buttonStyles } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { ForbiddenPanel } from "@/features/rbac/components/role-gate";
import { uniqueById } from "@/features/rbac/helpers";
import { useCoachStudentsQuery } from "@/features/rbac/hooks";

export function CoachStudentsView() {
  const t = useTranslations("Coach.students");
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
  } = useCoachStudentsQuery();
  const students = uniqueById((data?.pages ?? []).flatMap((page) => page.students));

  if (isError && error instanceof ApiError && error.status === 403) {
    return <ForbiddenPanel role="coach" />;
  }

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14">
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          {t("eyebrow")}
        </p>
        <h1 className="display-title max-w-4xl">
          {t("titleBefore")}<span className="text-[var(--accent)]">{t("titleAccent")}</span>
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)] sm:text-base">{t("description")}</p>
      </header>

      {isPending ? (
        <PageSkeleton label={t("loading")} />
      ) : isError ? (
        <ErrorState
          title={t("loadError")}
          description={errorMessage(error, t("loadErrorDescription"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      ) : students.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <ul className="grid gap-3" role="list">
            {students.map((student) => (
              <li key={student.id} className="flex flex-col gap-4 border border-[var(--line)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--line-2)] sm:flex-row sm:items-center sm:justify-between">
                <div className="grid min-w-0 gap-1">
                  <h2 className="text-lg font-bold leading-tight">{student.displayName || student.username}</h2>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-2)]" dir="ltr">@{student.username}</p>
                  {student.codeforcesHandle ? (
                    <p className="font-mono text-[11px] text-[var(--text-2)]">
                      {t("codeforces")}: <span dir="ltr">{student.codeforcesHandle}</span>
                    </p>
                  ) : null}
                  {student.bio ? <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">{student.bio}</p> : null}
                </div>
                <Link href={`/coach/students/${encodeURIComponent(student.id)}`} className={buttonStyles({ variant: "secondary", compact: true, className: "shrink-0" })}>
                  {t("viewStudent")}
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
      )}
    </main>
  );
}
