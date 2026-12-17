"use client";

import { useTranslations } from "next-intl";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { SelectField } from "@/features/account-settings/components/fields";
import type { AuditAction } from "@/lib/api/contracts";
import { errorMessage, formatDate } from "@/lib/utils";
import { uniqueById } from "@/features/rbac/helpers";
import { useAdminAuditQuery } from "@/features/rbac/hooks";

const ACTIONS: AuditAction[] = [
  "admin_bootstrapped",
  "role_changed",
  "user_deactivated",
  "user_reactivated",
  "user_sessions_revoked",
  "coach_link_assigned",
  "coach_link_unassigned",
];

interface AuditFilters {
  action: AuditAction | "";
  actorUserId: string;
  targetUserId: string;
}

export function AuditTab() {
  const t = useTranslations("Admin.audit");
  const [draft, setDraft] = useState<AuditFilters>({ action: "", actorUserId: "", targetUserId: "" });
  const [filters, setFilters] = useState<AuditFilters>({ action: "", actorUserId: "", targetUserId: "" });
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
  } = useAdminAuditQuery({
    action: filters.action || undefined,
    actorUserId: filters.actorUserId || undefined,
    targetUserId: filters.targetUserId || undefined,
  });
  const events = uniqueById((data?.pages ?? []).flatMap((page) => page.events));

  function submit(event: FormEvent) {
    event.preventDefault();
    setFilters({
      action: draft.action,
      actorUserId: draft.actorUserId.trim(),
      targetUserId: draft.targetUserId.trim(),
    });
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h2 className="text-2xl font-extrabold uppercase tracking-[-0.02em]">{t("title")}</h2>
        <p className="text-sm leading-6 text-[var(--text-2)]">{t("description")}</p>
      </header>

      <form onSubmit={submit} className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          label={t("actionLabel")}
          value={draft.action}
          onChange={(value) => setDraft((current) => ({ ...current, action: value as AuditAction | "" }))}
          options={[
            { value: "", label: t("allActions") },
            ...ACTIONS.map((action) => ({ value: action, label: t(`actions.${action}`) })),
          ]}
        />
        <label className="grid gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">{t("actorLabel")}</span>
          <input
            value={draft.actorUserId}
            onChange={(event) => setDraft((current) => ({ ...current, actorUserId: event.target.value }))}
            placeholder={t("userPlaceholder")}
            dir="ltr"
            className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
          />
        </label>
        <label className="grid gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">{t("targetLabel")}</span>
          <input
            value={draft.targetUserId}
            onChange={(event) => setDraft((current) => ({ ...current, targetUserId: event.target.value }))}
            placeholder={t("userPlaceholder")}
            dir="ltr"
            className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" compact>{t("filter")}</Button>
          <Button
            type="button"
            variant="secondary"
            compact
            onClick={() => {
              const empty: AuditFilters = { action: "", actorUserId: "", targetUserId: "" };
              setDraft(empty);
              setFilters(empty);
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
      ) : events.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <ul className="grid gap-3" role="list">
            {events.map((event) => (
              <li key={event.id} className="grid gap-3 border border-[var(--line)] bg-[var(--surface)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="inline-flex border border-[var(--line-2)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                    {t(`actions.${event.action}`)}
                  </span>
                  <time className="font-mono text-[11px] text-[var(--text-2)]" dir="ltr" dateTime={event.createdAt}>
                    {formatDate(event.createdAt)}
                  </time>
                </div>
                <dl className="grid gap-3 text-xs sm:grid-cols-3">
                  <div className="grid gap-1">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">{t("colActor")}</dt>
                    <dd className="break-all font-mono" dir="ltr">{event.actorUserId ?? "—"}</dd>
                  </div>
                  <div className="grid gap-1">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">{t("colTarget")}</dt>
                    <dd className="break-all font-mono" dir="ltr">{event.targetUserId ?? "—"}</dd>
                  </div>
                  <div className="grid gap-1">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">{t("colRequest")}</dt>
                    <dd className="break-all">{event.ip ?? "—"}{event.userAgent ? ` · ${event.userAgent}` : ""}</dd>
                  </div>
                </dl>
                <details className="text-xs">
                  <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-2)]">{t("metadata")}</summary>
                  <pre className="mt-2 overflow-x-auto border border-[var(--line)] bg-[var(--surface-2)] p-3 font-mono text-[11px]" dir="ltr">
                    {JSON.stringify(event.metadata, null, 2)}
                  </pre>
                </details>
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
