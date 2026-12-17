"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { SelectField } from "@/features/account-settings/components/fields";
import { cn, errorMessage, formatDate } from "@/lib/utils";
import {
  useAdminCoachStudentsQuery,
  useAdminUserOptionsQuery,
  useAssignCoachStudentMutation,
  useRemoveCoachStudentMutation,
} from "@/features/rbac/hooks";

export function CoachLinksTab() {
  const t = useTranslations("Admin.coachLinks");
  const coachesQuery = useAdminUserOptionsQuery("coach");
  const studentsQuery = useAdminUserOptionsQuery("user");
  const coaches = coachesQuery.data?.users ?? [];
  const students = studentsQuery.data?.users ?? [];
  const [selectedCoachId, setSelectedCoachId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const activeCoachId = selectedCoachId || coaches[0]?.id || "";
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

  const links = Array.from(
    new Map(
      (data?.pages ?? []).flatMap((page) => page.students).map((link) => [link.student.id, link]),
    ).values(),
  );

  async function handleAssign() {
    if (!selectedStudentId) return;
    try {
      await assign.mutateAsync(selectedStudentId);
      toast.success(t("assigned"));
      setSelectedStudentId("");
    } catch (cause) {
      toast.error(errorMessage(cause, t("actionError")));
    }
  }

  async function handleRemove(studentId: string) {
    try {
      await remove.mutateAsync(studentId);
      toast.success(t("removed"));
    } catch (cause) {
      toast.error(errorMessage(cause, t("actionError")));
    }
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h2 className="text-2xl font-extrabold uppercase tracking-[-0.02em]">{t("title")}</h2>
        <p className="text-sm leading-6 text-[var(--text-2)]">{t("description")}</p>
      </header>

      <div className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-2">
        <SelectField
          label={t("coachLabel")}
          value={activeCoachId}
          onChange={setSelectedCoachId}
          options={[
            { value: "", label: coaches.length === 0 ? t("noCoaches") : t("selectCoach") },
            ...coaches.map((coach) => ({
              value: coach.id,
              label: `${coach.displayName || coach.username} (${coach.username})`,
            })),
          ]}
        />
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <SelectField
            label={t("studentLabel")}
            value={selectedStudentId}
            onChange={setSelectedStudentId}
            disabled={!activeCoachId || students.length === 0}
            options={[
              { value: "", label: students.length === 0 ? t("noStudents") : t("selectStudent") },
              ...students.map((student) => ({
                value: student.id,
                label: `${student.displayName || student.username} (${student.username})`,
              })),
            ]}
          />
          <Button compact pending={assign.isPending} pendingLabel={t("assigning")} disabled={!activeCoachId || !selectedStudentId} onClick={() => void handleAssign()}>
            {t("assign")}
          </Button>
        </div>
      </div>

      {!activeCoachId ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : isPending ? (
        <PageSkeleton label={t("loading")} />
      ) : isError ? (
        <ErrorState
          title={t("loadError")}
          description={errorMessage(error, t("loadErrorDescription"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      ) : links.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <ul className="grid gap-3" role="list">
            {links.map((link) => (
              <li key={link.student.id} className="flex flex-col gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="grid gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold">{link.student.displayName || link.student.username}</h3>
                    <span className={cn("inline-flex border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]", link.eligible ? "border-[var(--ok)] text-[var(--ok)]" : "border-[var(--danger)] text-[var(--danger)]")}>
                      {link.eligible ? t("eligible") : t("ineligible")}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[var(--text-2)]" dir="ltr">@{link.student.username} · {link.student.email}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">{t("linkedSince", { date: formatDate(link.createdAt) })}</p>
                </div>
                <Button
                  variant="danger"
                  compact
                  pending={remove.isPending && remove.variables === link.student.id}
                  pendingLabel={t("removing")}
                  onClick={() => void handleRemove(link.student.id)}
                >
                  {t("remove")}
                </Button>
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
    </div>
  );
}
