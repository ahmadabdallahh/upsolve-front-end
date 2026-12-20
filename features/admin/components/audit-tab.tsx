"use client";

import { useLocale, useTranslations } from "next-intl";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { useValidationMessage } from "@/components/use-validation-message";
import { SelectField } from "@/features/account-settings/components/fields";
import { LoadMore } from "@/features/rbac/components/load-more";
import { ForbiddenPanel } from "@/features/rbac/components/role-gate";
import { uniqueById } from "@/features/rbac/helpers";
import { parseOptionalUuid } from "@/features/rbac/schemas";
import { useAdminAuditQuery, useSessionExpiredRedirect } from "@/features/rbac/hooks";
import { ApiError } from "@/lib/api/client";
import type { AuditAction } from "@/lib/api/contracts";
import { errorMessage, formatDate } from "@/lib/utils";

const ACTIONS: AuditAction[] = [
  "admin_bootstrapped",
  "role_changed",
  "user_deactivated",
  "user_reactivated",
  "user_sessions_revoked",
  "coach_link_assigned",
  "coach_link_unassigned",
  "privileged_data_read",
  "privileged_data_exported",
];

interface AuditFilters {
  action: AuditAction | "";
  actorUserId: string;
  targetUserId: string;
}

export function AuditTab() {
  const t = useTranslations("Admin.audit");
  const locale = useLocale();
  const translate = useValidationMessage();
  const [draft, setDraft] = useState<AuditFilters>({
    action: "",
    actorUserId: "",
    targetUserId: "",
  });
  const [filters, setFilters] = useState<AuditFilters>({
    action: "",
    actorUserId: "",
    targetUserId: "",
  });
  const [fieldErrors, setFieldErrors] = useState<{ actorUserId?: string; targetUserId?: string }>(
    {},
  );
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
  const sessionExpired = useSessionExpiredRedirect(error);
  const events = uniqueById((data?.pages ?? []).flatMap((page) => page.events));

  function submit(event: FormEvent) {
    event.preventDefault();
    const actor = parseOptionalUuid(draft.actorUserId);
    const target = parseOptionalUuid(draft.targetUserId);
    const nextErrors: { actorUserId?: string; targetUserId?: string } = {};
    if (!actor.ok) nextErrors.actorUserId = translate(actor.error) ?? actor.error;
    if (!target.ok) nextErrors.targetUserId = translate(target.error) ?? target.error;
    setFieldErrors(nextErrors);
    if (!actor.ok || !target.ok) return;
    setFilters({
      action: draft.action,
      actorUserId: actor.value,
      targetUserId: target.value,
    });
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
        className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <SelectField
          label={t("actionLabel")}
          value={draft.action}
          onChange={(value) =>
            setDraft((current) => ({ ...current, action: value as AuditAction | "" }))
          }
          options={[
            { value: "", label: t("allActions") },
            ...ACTIONS.map((action) => ({ value: action, label: t(`actions.${action}`) })),
          ]}
        />
        <label className="grid gap-2">
          <span className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
            {t("actorLabel")}
          </span>
          <input
            value={draft.actorUserId}
            onChange={(event) =>
              setDraft((current) => ({ ...current, actorUserId: event.target.value }))
            }
            placeholder={t("userPlaceholder")}
            dir="ltr"
            aria-invalid={fieldErrors.actorUserId ? true : undefined}
            aria-describedby={fieldErrors.actorUserId ? "admin-audit-actor-error" : undefined}
            className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
          />
          {fieldErrors.actorUserId ? (
            <p id="admin-audit-actor-error" role="alert" className="text-xs text-[var(--danger)]">
              {fieldErrors.actorUserId}
            </p>
          ) : null}
        </label>
        <label className="grid gap-2">
          <span className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
            {t("targetLabel")}
          </span>
          <input
            value={draft.targetUserId}
            onChange={(event) =>
              setDraft((current) => ({ ...current, targetUserId: event.target.value }))
            }
            placeholder={t("userPlaceholder")}
            dir="ltr"
            aria-invalid={fieldErrors.targetUserId ? true : undefined}
            aria-describedby={fieldErrors.targetUserId ? "admin-audit-target-error" : undefined}
            className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
          />
          {fieldErrors.targetUserId ? (
            <p id="admin-audit-target-error" role="alert" className="text-xs text-[var(--danger)]">
              {fieldErrors.targetUserId}
            </p>
          ) : null}
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" compact>
            {t("filter")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            compact
            onClick={() => {
              const empty: AuditFilters = { action: "", actorUserId: "", targetUserId: "" };
              setFieldErrors({});
              setDraft(empty);
              setFilters(empty);
            }}
          >
            {t("reset")}
          </Button>
        </div>
      </form>

      {isPending ? (
        <PageSkeleton label={t("loading")} embedded />
      ) : isError && events.length === 0 ? (
        <ErrorState
          headingLevel={3}
          title={t("loadError")}
          description={errorMessage(error, t("loadErrorDescription"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      ) : events.length === 0 ? (
        <EmptyState headingLevel={3} title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <ul className="grid gap-3" role="list">
            {events.map((event) => (
              <li
                key={event.id}
                className="grid gap-3 border border-[var(--line)] bg-[var(--surface)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="inline-flex border border-[var(--line-2)] px-2 py-0.5 font-mono text-label-strong font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                    {t(`actions.${event.action}`)}
                  </span>
                  <time
                    className="font-mono text-label-strong text-[var(--text-2)]"
                    dir="ltr"
                    dateTime={event.createdAt}
                  >
                    {formatDate(event.createdAt, undefined, locale)}
                  </time>
                </div>
                <dl className="grid gap-3 text-xs sm:grid-cols-3">
                  <div className="grid gap-1">
                    <dt className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                      {t("colActor")}
                    </dt>
                    <dd className="break-all font-mono" dir="ltr">
                      {event.actorUserId ?? "—"}
                    </dd>
                  </div>
                  <div className="grid gap-1">
                    <dt className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                      {t("colTarget")}
                    </dt>
                    <dd className="break-all font-mono" dir="ltr">
                      {event.targetUserId ?? "—"}
                    </dd>
                  </div>
                  <div className="grid gap-1">
                    <dt className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                      {t("colRequest")}
                    </dt>
                    <dd className="break-all">
                      {event.ip ?? "—"}
                      {event.userAgent ? ` · ${event.userAgent}` : ""}
                    </dd>
                  </div>
                </dl>
                <details className="text-xs">
                  <summary className="cursor-pointer font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--text-2)]">
                    {t("metadata")}
                  </summary>
                  <pre
                    className="mt-2 overflow-x-auto border border-[var(--line)] bg-[var(--surface-2)] p-3 font-mono text-label-strong"
                    dir="ltr"
                  >
                    {JSON.stringify(event.metadata, null, 2)}
                  </pre>
                </details>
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
