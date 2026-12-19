"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { FormEvent, useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { useValidationMessage } from "@/components/use-validation-message";
import { SelectField } from "@/features/account-settings/components/fields";
import { LoadMore } from "@/features/rbac/components/load-more";
import { ForbiddenPanel } from "@/features/rbac/components/role-gate";
import { ANALYSIS_STATUS_BADGE, uniqueById } from "@/features/rbac/helpers";
import { parseOptionalUuid } from "@/features/rbac/schemas";
import { useAdminAnalysesQuery, useSessionExpiredRedirect } from "@/features/rbac/hooks";
import { ApiError } from "@/lib/api/client";
import type { AnalysisStatus } from "@/lib/api/contracts";
import { cn, errorMessage, formatDate } from "@/lib/utils";

export function AnalysesTab() {
  const t = useTranslations("Admin.analyses");
  const tStatus = useTranslations("Report.statuses");
  const locale = useLocale();
  const translate = useValidationMessage();
  const [draft, setDraft] = useState<{ userId: string; status: AnalysisStatus | "" }>({
    userId: "",
    status: "",
  });
  const [filters, setFilters] = useState<{ userId: string; status: AnalysisStatus | "" }>({
    userId: "",
    status: "",
  });
  const [userIdError, setUserIdError] = useState<string | null>(null);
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
  const sessionExpired = useSessionExpiredRedirect(error);
  const analyses = uniqueById((data?.pages ?? []).flatMap((page) => page.analyses));

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = parseOptionalUuid(draft.userId);
    if (!parsed.ok) {
      setUserIdError(translate(parsed.error) ?? parsed.error);
      return;
    }
    setUserIdError(null);
    setFilters({ userId: parsed.value, status: draft.status });
  }

  if (sessionExpired) return <PageSkeleton label={t("loading")} embedded />;
  if (isError && error instanceof ApiError && error.status === 403) {
    return <ForbiddenPanel role="admin" homeHref="/dashboard" embedded />;
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h2 className="text-2xl font-extrabold uppercase tracking-[-0.02em]">{t("title")}</h2>
        <p className="text-sm leading-6 text-[var(--text-2)]">{t("description")}</p>
      </header>

      <form
        onSubmit={submit}
        className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-2"
      >
        <label className="grid gap-2">
          <span className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
            {t("userLabel")}
          </span>
          <input
            value={draft.userId}
            onChange={(event) =>
              setDraft((current) => ({ ...current, userId: event.target.value }))
            }
            placeholder={t("userPlaceholder")}
            dir="ltr"
            aria-invalid={userIdError ? true : undefined}
            aria-describedby={userIdError ? "admin-analyses-user-error" : undefined}
            className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
          />
          {userIdError ? (
            <p id="admin-analyses-user-error" role="alert" className="text-xs text-[var(--danger)]">
              {userIdError}
            </p>
          ) : null}
        </label>
        <SelectField
          label={t("statusLabel")}
          value={draft.status}
          onChange={(value) =>
            setDraft((current) => ({ ...current, status: value as AnalysisStatus | "" }))
          }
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
          <Button type="submit" compact>
            {t("filter")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            compact
            onClick={() => {
              setUserIdError(null);
              setDraft({ userId: "", status: "" });
              setFilters({ userId: "", status: "" });
            }}
          >
            {t("reset")}
          </Button>
        </div>
      </form>

      {isPending ? (
        <PageSkeleton label={t("loading")} embedded />
      ) : isError && analyses.length === 0 ? (
        <ErrorState
          headingLevel={3}
          title={t("loadError")}
          description={errorMessage(error, t("loadErrorDescription"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      ) : analyses.length === 0 ? (
        <EmptyState headingLevel={3} title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <div
            role="region"
            tabIndex={0}
            aria-label={t("tableLabel")}
            className="overflow-x-auto border border-[var(--line)]"
          >
            <table className="w-full min-w-[760px] border-collapse text-start text-sm">
              <thead className="bg-[var(--surface-2)] font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--text-2)]">
                <tr>
                  <th scope="col" className="px-3 py-3">
                    {t("colHandle")}
                  </th>
                  <th scope="col" className="px-3 py-3">
                    {t("colOwner")}
                  </th>
                  <th scope="col" className="px-3 py-3">
                    {t("colStatus")}
                  </th>
                  <th scope="col" className="px-3 py-3">
                    {t("colCreated")}
                  </th>
                  <th scope="col" className="px-3 py-3">
                    <span className="sr-only">{t("colActions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {analyses.map((analysis) => (
                  <tr key={analysis.id} className="border-t border-[var(--line)] align-top">
                    <td className="px-3 py-3 font-semibold">{analysis.codeforcesUsername}</td>
                    <td className="px-3 py-3">
                      <p>{analysis.owner.username}</p>
                      <p
                        className="break-all font-mono text-label-strong text-[var(--muted)]"
                        dir="ltr"
                      >
                        {analysis.owner.email}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "inline-flex border px-2 py-0.5 font-mono text-label-strong font-semibold uppercase tracking-[0.08em]",
                          ANALYSIS_STATUS_BADGE[analysis.status],
                        )}
                      >
                        {tStatus(analysis.status)}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap font-mono text-label-strong text-[var(--text-2)]">
                      {formatDate(analysis.createdAt, undefined, locale)}
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        href={`/admin/analyses/${encodeURIComponent(analysis.id)}`}
                        className={buttonStyles({ variant: "secondary", compact: true })}
                      >
                        {t("view")}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
