"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { SelectField } from "@/features/account-settings/components/fields";
import { LoadMore } from "@/features/rbac/components/load-more";
import { ForbiddenPanel } from "@/features/rbac/components/role-gate";
import { uniqueBy, uniqueById } from "@/features/rbac/helpers";
import {
  useAdminCoachStudentsQuery,
  useAdminUserOptionsQuery,
  useAssignCoachStudentMutation,
  useRemoveCoachStudentMutation,
  useSessionExpiredRedirect,
} from "@/features/rbac/hooks";
import { ApiError } from "@/lib/api/client";
import { cn, errorMessage, formatDate } from "@/lib/utils";

export function CoachLinksTab() {
  const t = useTranslations("Admin.coachLinks");
  const locale = useLocale();
  const coachesQuery = useAdminUserOptionsQuery("coach");
  const studentsQuery = useAdminUserOptionsQuery("user");
  const coaches = uniqueById((coachesQuery.data?.pages ?? []).flatMap((page) => page.users));
  const students = uniqueById((studentsQuery.data?.pages ?? []).flatMap((page) => page.users));
  const verifiedCoaches = coaches.filter((user) => user.isVerified);
  const verifiedStudents = students.filter((user) => user.isVerified);
  const hasUnverified =
    coaches.some((user) => !user.isVerified) || students.some((user) => !user.isVerified);
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const confirmRemoveRef = useRef<HTMLButtonElement>(null);
  const activeCoachId = selectedCoachId !== null ? selectedCoachId : (verifiedCoaches[0]?.id ?? "");
  useEffect(() => {
    if (confirmRemoveId) confirmRemoveRef.current?.focus();
  }, [confirmRemoveId]);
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
  } = useAdminCoachStudentsQuery(activeCoachId);
  const assign = useAssignCoachStudentMutation(activeCoachId);
  const remove = useRemoveCoachStudentMutation(activeCoachId);
  const optionsError = coachesQuery.error ?? studentsQuery.error;
  const sessionExpired = useSessionExpiredRedirect(optionsError ?? error);

  const links = uniqueBy(
    (data?.pages ?? []).flatMap((page) => page.students),
    (link) => link.student.id,
  );

  async function handleAssign() {
    if (!selectedStudentId) return;
    setFeedback(null);
    try {
      await assign.mutateAsync(selectedStudentId);
      setFeedback(t("assigned"));
      toast.success(t("assigned"));
      setSelectedStudentId("");
    } catch (cause) {
      const message =
        cause instanceof ApiError && cause.code === "COACH_LINK_NOT_ELIGIBLE"
          ? t("notEligible")
          : errorMessage(cause, t("actionError"));
      setFeedback(message);
      toast.error(message);
    }
  }

  async function handleRemove(studentId: string) {
    setConfirmRemoveId(null);
    setFeedback(null);
    try {
      await remove.mutateAsync(studentId);
      setFeedback(t("removed"));
      toast.success(t("removed"), {
        action: {
          label: t("undo"),
          onClick: () => void handleUndoRemove(studentId),
        },
      });
    } catch (cause) {
      const message = errorMessage(cause, t("actionError"));
      setFeedback(message);
      toast.error(message);
    }
  }

  async function handleUndoRemove(studentId: string) {
    setFeedback(null);
    try {
      await assign.mutateAsync(studentId);
      setFeedback(t("assigned"));
      toast.success(t("assigned"));
    } catch (cause) {
      const message =
        cause instanceof ApiError && cause.code === "COACH_LINK_NOT_ELIGIBLE"
          ? t("notEligible")
          : errorMessage(cause, t("actionError"));
      setFeedback(message);
      toast.error(message);
    }
  }

  if (sessionExpired) return <PageSkeleton label={t("loading")} embedded />;
  if (optionsError instanceof ApiError && optionsError.status === 403) {
    return <ForbiddenPanel role="admin" homeHref="/dashboard" embedded />;
  }
  if (optionsError) {
    return (
      <ErrorState
        headingLevel={3}
        title={t("loadError")}
        description={errorMessage(optionsError, t("loadErrorDescription"))}
        onRetry={() => {
          void coachesQuery.refetch();
          void studentsQuery.refetch();
        }}
        pending={coachesQuery.isFetching || studentsQuery.isFetching}
      />
    );
  }
  if (coachesQuery.isPending || studentsQuery.isPending) {
    return <PageSkeleton label={t("loading")} embedded />;
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h2 className="text-2xl font-extrabold uppercase tracking-[-0.02em]">{t("title")}</h2>
        <p className="text-sm leading-6 text-[var(--text-2)]">{t("description")}</p>
      </header>

      <div className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <SelectField
            label={t("coachLabel")}
            value={activeCoachId}
            onChange={setSelectedCoachId}
            options={[
              {
                value: "",
                label: verifiedCoaches.length === 0 ? t("noCoaches") : t("selectCoach"),
              },
              ...coaches.map((coach) => ({
                value: coach.id,
                label: `${coach.displayName || coach.username} (${coach.username})${coach.isVerified ? "" : ` · ${t("unverified")}`}`,
                disabled: !coach.isVerified,
              })),
            ]}
          />
          {coachesQuery.hasNextPage ? (
            <LoadMore
              ariaLabel={t("loadMoreCoaches")}
              hasNextPage={coachesQuery.hasNextPage}
              isFetchingNextPage={coachesQuery.isFetchingNextPage}
              isFetchNextPageError={coachesQuery.isFetchNextPageError}
              fetchNextPage={coachesQuery.fetchNextPage}
            />
          ) : null}
        </div>
        <div className="grid content-start gap-2">
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <SelectField
              label={t("studentLabel")}
              value={selectedStudentId}
              onChange={setSelectedStudentId}
              disabled={!activeCoachId || verifiedStudents.length === 0}
              options={[
                {
                  value: "",
                  label: verifiedStudents.length === 0 ? t("noStudents") : t("selectStudent"),
                },
                ...students.map((student) => ({
                  value: student.id,
                  label: `${student.displayName || student.username} (${student.username})${student.isVerified ? "" : ` · ${t("unverified")}`}`,
                  disabled: !student.isVerified,
                })),
              ]}
            />
            <Button
              compact
              pending={assign.isPending}
              pendingLabel={t("assigning")}
              disabled={!activeCoachId || !selectedStudentId}
              onClick={() => void handleAssign()}
            >
              {t("assign")}
            </Button>
          </div>
          {hasUnverified ? (
            <p className="text-xs leading-5 text-[var(--warn)]">{t("unverifiedHint")}</p>
          ) : null}
          {studentsQuery.hasNextPage ? (
            <LoadMore
              ariaLabel={t("loadMoreStudents")}
              hasNextPage={studentsQuery.hasNextPage}
              isFetchingNextPage={studentsQuery.isFetchingNextPage}
              isFetchNextPageError={studentsQuery.isFetchNextPageError}
              fetchNextPage={studentsQuery.fetchNextPage}
            />
          ) : null}
        </div>
      </div>
      {feedback ? (
        <p role="status" className="text-xs text-[var(--text-2)]">
          {feedback}
        </p>
      ) : null}

      {!activeCoachId ? (
        <EmptyState headingLevel={3} title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : isPending ? (
        <PageSkeleton label={t("loading")} embedded />
      ) : isError && links.length === 0 ? (
        <ErrorState
          headingLevel={3}
          title={t("loadError")}
          description={errorMessage(error, t("loadErrorDescription"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      ) : links.length === 0 ? (
        <EmptyState headingLevel={3} title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <ul className="grid gap-3" role="list">
            {links.map((link) => (
              <li
                key={link.student.id}
                className="flex flex-col gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="grid gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold">
                      {link.student.displayName || link.student.username}
                    </h3>
                    <span
                      className={cn(
                        "inline-flex border px-2 py-0.5 font-mono text-label-strong uppercase tracking-[0.08em]",
                        link.eligible
                          ? "border-[var(--ok)] text-[var(--ok)]"
                          : "border-[var(--danger)] text-[var(--danger)]",
                      )}
                    >
                      {link.eligible ? t("eligible") : t("ineligible")}
                    </span>
                  </div>
                  <p className="font-mono text-label-strong text-[var(--text-2)]" dir="ltr">
                    @{link.student.username} · {link.student.email}
                  </p>
                  <p className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                    {t("linkedSince", { date: formatDate(link.createdAt, undefined, locale) })}
                  </p>
                </div>
                {confirmRemoveId === link.student.id ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      ref={confirmRemoveRef}
                      variant="danger"
                      compact
                      pending={remove.isPending && remove.variables === link.student.id}
                      pendingLabel={t("removing")}
                      onClick={() => void handleRemove(link.student.id)}
                    >
                      {t("confirmRemove", {
                        user: link.student.displayName || link.student.username,
                      })}
                    </Button>
                    <Button compact variant="ghost" onClick={() => setConfirmRemoveId(null)}>
                      {t("cancel")}
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="danger"
                    compact
                    onClick={() => setConfirmRemoveId(link.student.id)}
                  >
                    {t("remove")}
                  </Button>
                )}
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
    </div>
  );
}
