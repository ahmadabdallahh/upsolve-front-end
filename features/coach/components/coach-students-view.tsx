"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { buttonStyles } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { LoadMore } from "@/features/rbac/components/load-more";
import { ForbiddenPanel } from "@/features/rbac/components/role-gate";
import { uniqueById } from "@/features/rbac/helpers";
import { useCoachStudentsQuery, useSessionExpiredRedirect } from "@/features/rbac/hooks";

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
  const sessionExpired = useSessionExpiredRedirect(error);
  const students = uniqueById((data?.pages ?? []).flatMap((page) => page.students));

  if (isError && sessionExpired) return <PageSkeleton label={t("loading")} />;
  if (isError && error instanceof ApiError && error.status === 403) {
    return <ForbiddenPanel role="coach" homeHref="/dashboard" />;
  }

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14"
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
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)] sm:text-base">
          {t("description")}
        </p>
      </header>

      {isPending ? (
        <PageSkeleton label={t("loading")} embedded />
      ) : isError && students.length === 0 ? (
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
              <li
                key={student.id}
                className="flex flex-col gap-4 border border-[var(--line)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--line-2)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="grid min-w-0 gap-1">
                  <h2 className="text-lg font-bold leading-tight">
                    {student.displayName || student.username}
                  </h2>
                  <p
                    className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--text-2)]"
                    dir="ltr"
                  >
                    @{student.username}
                  </p>
                  {student.codeforcesHandle ? (
                    <p className="font-mono text-label-strong text-[var(--text-2)]">
                      {t("codeforces")}: <span dir="ltr">{student.codeforcesHandle}</span>
                    </p>
                  ) : null}
                  {student.bio ? (
                    <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">{student.bio}</p>
                  ) : null}
                </div>
                <Link
                  href={`/coach/students/${encodeURIComponent(student.id)}`}
                  className={buttonStyles({
                    variant: "secondary",
                    compact: true,
                    className: "shrink-0",
                  })}
                >
                  {t("viewStudent")}
                </Link>
              </li>
            ))}
          </ul>
          <LoadMore
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            isFetchNextPageError={isFetchNextPageError}
            fetchNextPage={fetchNextPage}
          />
        </>
      )}
    </main>
  );
}
