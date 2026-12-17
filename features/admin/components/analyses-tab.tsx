"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { FormEvent, useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { SelectField } from "@/features/account-settings/components/fields";
import type { AnalysisStatus } from "@/lib/api/contracts";
import { cn, errorMessage, formatDate } from "@/lib/utils";
import { uniqueById } from "@/features/rbac/helpers";
import { useAdminAnalysesQuery } from "@/features/rbac/hooks";

const STATUS_BADGE: Record<AnalysisStatus, string> = {
  pending: "border-[var(--line-2)] text-[var(--text-2)]",
  processing: "border-[var(--accent)] text-[var(--accent)]",
  completed: "border-[var(--ok)] text-[var(--ok)]",
  failed: "border-[var(--danger)] text-[var(--danger)]",
  cancelled: "border-[var(--warn)] text-[var(--warn)]",
};

export function AnalysesTab() {
  const t = useTranslations("Admin.analyses");
  const tStatus = useTranslations("Report.statuses");
  const [draft, setDraft] = useState<{ userId: string; status: AnalysisStatus | "" }>({ userId: "", status: "" });
  const [filters, setFilters] = useState<{ userId: string; status: AnalysisStatus | "" }>({ userId: "", status: "" });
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
  } = useAdminAnalysesQuery({
    userId: filters.userId || undefined,
    status: filters.status || undefined,
  });
  const analyses = uniqueById((data?.pages ?? []).flatMap((page) => page.analyses));

  function submit(event: FormEvent) {
    event.preventDefault();
    setFilters({ userId: draft.userId.trim(), status: draft.status });
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h2 className="text-2xl font-extrabold uppercase tracking-[-0.02em]">{t("title")}</h2>
        <p className="text-sm leading-6 text-[var(--text-2)]">{t("description")}</p>
      </header>

      <form onSubmit={submit} className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-2">
        <label className="grid gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">{t("userLabel")}</span>
          <input
            value={draft.userId}
            onChange={(event) => setDraft((current) => ({ ...current, userId: event.target.value }))}
            placeholder={t("userPlaceholder")}
            dir="ltr"
            className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
          />
        </label>
        <SelectField
          label={t("statusLabel")}
          value={draft.status}
          onChange={(value) => setDraft((current) => ({ ...current, status: value as AnalysisStatus | "" }))}
          options={[
            { value: "", label: t("allStatuses") },
            { value: "pending", label: tStatus("pending") },
            { value: "processing", label: tStatus("processing") },
            { value: "completed", label: tStatus("completed") },
            { value: "failed", label: tStatus("failed") },
            { value: "cancelled", label: tStatus("cancelled") },
          ]}
        />
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" compact>{t("filter")}</Button>
          <Button
            type="button"
            variant="secondary"
            compact
            onClick={() => {
              setDraft({ userId: "", status: "" });
              setFilters({ userId: "", status: "" });
            }}
          >
            {t("reset")}
          </Button>
        </div>
      </form>

      {isPending ? (
        <PageSkeleton label={t("loading")} />
      ) : isError ? (
        <ErrorState
          title={t("loadError")}
          description={errorMessage(error, t("loadErrorDescription"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      ) : analyses.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <div className="overflow-x-auto border border-[var(--line)]">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-[var(--surface-2)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-2)]">
                <tr>
                  <th className="px-3 py-3">{t("colHandle")}</th>
                  <th className="px-3 py-3">{t("colOwner")}</th>
                  <th className="px-3 py-3">{t("colStatus")}</th>
                  <th className="px-3 py-3">{t("colCreated")}</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {analyses.map((analysis) => (
                  <tr key={analysis.id} className="border-t border-[var(--line)] align-top">
                    <td className="px-3 py-3 font-semibold">{analysis.codeforcesUsername}</td>
                    <td className="px-3 py-3">
                      <p>{analysis.owner.username}</p>
                      <p className="break-all font-mono text-[11px] text-[var(--muted)]" dir="ltr">{analysis.owner.email}</p>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn("inline-flex border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]", STATUS_BADGE[analysis.status])}>
                        {tStatus(analysis.status)}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap font-mono text-[11px] text-[var(--text-2)]">{formatDate(analysis.createdAt)}</td>
                    <td className="px-3 py-3">
                      <Link href={`/admin/analyses/${encodeURIComponent(analysis.id)}`} className={buttonStyles({ variant: "secondary", compact: true })}>
                        {t("view")}
                      </Link>
                    </td>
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
      )}
    </div>
  );
}
