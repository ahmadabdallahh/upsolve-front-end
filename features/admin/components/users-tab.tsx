"use client";

import { useLocale, useTranslations } from "next-intl";
import { FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { useValidationMessage } from "@/components/use-validation-message";
import { SelectField } from "@/features/account-settings/components/fields";
import { useSessionQuery } from "@/features/auth/hooks";
import { LoadMore } from "@/features/rbac/components/load-more";
import { ForbiddenPanel } from "@/features/rbac/components/role-gate";
import type { AdminUser, AdminUserDetail, UserRole } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/client";
import { cn, errorMessage, formatDate } from "@/lib/utils";
import { uniqueById } from "@/features/rbac/helpers";
import { adminUserSearchSchema } from "@/features/rbac/schemas";
import {
  useAdminUserQuery,
  useAdminUsersInfiniteQuery,
  useDeactivateUserMutation,
  useReactivateUserMutation,
  useRevokeUserSessionsMutation,
  useSessionExpiredRedirect,
  useUpdateRoleMutation,
} from "@/features/rbac/hooks";

const ROLE_KEYS: Record<UserRole, "roleUser" | "roleAdmin" | "roleCoach"> = {
  user: "roleUser",
  admin: "roleAdmin",
  coach: "roleCoach",
};

interface UserFilters {
  query: string;
  role: UserRole | "";
  status: "active" | "deactivated" | "";
}

export function UsersTab() {
  const t = useTranslations("Admin.users");
  const tRbac = useTranslations("Rbac");
  const locale = useLocale();
  const [draft, setDraft] = useState<UserFilters>({ query: "", role: "", status: "" });
  const [filters, setFilters] = useState<UserFilters>({ query: "", role: "", status: "" });
  const [queryError, setQueryError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const translate = useValidationMessage();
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
  } = useAdminUsersInfiniteQuery({
    query: filters.query || undefined,
    role: filters.role || undefined,
    status: filters.status || undefined,
  });
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);
  const users = uniqueById((data?.pages ?? []).flatMap((page) => page.users));

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = adminUserSearchSchema.safeParse(draft.query);
    if (!parsed.success) {
      setQueryError(translate(parsed.error.issues[0]?.message) ?? t("searchError"));
      return;
    }
    setQueryError(null);
    setFilters({ ...draft, query: parsed.data });
  }

  function reset() {
    setQueryError(null);
    setDraft({ query: "", role: "", status: "" });
    setFilters({ query: "", role: "", status: "" });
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

      {selectedId ? <UserDetailPanel key={selectedId} userId={selectedId} /> : null}

      <form
        onSubmit={submit}
        className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <label className="grid gap-2 sm:col-span-2">
          <span className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
            {t("searchLabel")}
          </span>
          <input
            value={draft.query}
            onChange={(event) => setDraft((current) => ({ ...current, query: event.target.value }))}
            placeholder={t("searchPlaceholder")}
            aria-invalid={queryError ? true : undefined}
            aria-describedby={queryError ? "admin-users-query-error" : undefined}
            className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 text-sm outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
          />
          {queryError ? (
            <p id="admin-users-query-error" role="alert" className="text-xs text-[var(--danger)]">
              {queryError}
            </p>
          ) : null}
        </label>
        <SelectField
          label={t("roleLabel")}
          value={draft.role}
          onChange={(value) =>
            setDraft((current) => ({ ...current, role: value as UserFilters["role"] }))
          }
          options={[
            { value: "", label: t("allRoles") },
            { value: "user", label: tRbac("roleUser") },
            { value: "admin", label: tRbac("roleAdmin") },
            { value: "coach", label: tRbac("roleCoach") },
          ]}
        />
        <SelectField
          label={t("statusLabel")}
          value={draft.status}
          onChange={(value) =>
            setDraft((current) => ({ ...current, status: value as UserFilters["status"] }))
          }
          options={[
            { value: "", label: t("allStatuses") },
            { value: "active", label: t("active") },
            { value: "deactivated", label: t("deactivated") },
          ]}
        />
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
          <Button type="submit" compact>
            {t("search")}
          </Button>
          <Button type="button" variant="secondary" compact onClick={reset}>
            {t("reset")}
          </Button>
        </div>
      </form>

      {isPending ? (
        <PageSkeleton label={t("loading")} embedded />
      ) : isError && users.length === 0 ? (
        <ErrorState
          headingLevel={3}
          title={t("loadError")}
          description={errorMessage(error, t("loadErrorDescription"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      ) : users.length === 0 ? (
        <EmptyState headingLevel={3} title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <div
            role="region"
            tabIndex={0}
            aria-label={t("tableLabel")}
            className="overflow-x-auto border border-[var(--line)]"
          >
            <table className="w-full min-w-[640px] border-collapse text-start text-sm">
              <thead className="bg-[var(--surface-2)] font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--text-2)]">
                <tr>
                  <th scope="col" className="px-3 py-3">
                    {t("colUser")}
                  </th>
                  <th scope="col" className="px-3 py-3">
                    {t("colEmail")}
                  </th>
                  <th scope="col" className="px-3 py-3">
                    {t("colRole")}
                  </th>
                  <th scope="col" className="px-3 py-3">
                    {t("colVerified")}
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
                {users.map((user) => (
                  <tr key={user.id} className="border-t border-[var(--line)] align-top">
                    <td className="px-3 py-3">
                      <p className="font-semibold">{user.displayName || user.username}</p>
                      <p className="font-mono text-label-strong text-[var(--muted)]" dir="ltr">
                        @{user.username}
                      </p>
                    </td>
                    <td className="px-3 py-3 break-all" dir="ltr">
                      {user.email}
                    </td>
                    <td className="px-3 py-3">{tRbac(ROLE_KEYS[user.role])}</td>
                    <td className="px-3 py-3">
                      <VerificationBadge verified={user.isVerified} />
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "inline-flex border px-2 py-0.5 font-mono text-label-strong uppercase tracking-[0.08em]",
                          user.deactivatedAt
                            ? "border-[var(--danger)] text-[var(--danger)]"
                            : "border-[var(--ok)] text-[var(--ok)]",
                        )}
                      >
                        {user.deactivatedAt ? t("deactivated") : t("active")}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap font-mono text-label-strong text-[var(--text-2)]">
                      {formatDate(user.createdAt, undefined, locale)}
                    </td>
                    <td className="px-3 py-3">
                      <Button
                        variant={selectedId === user.id ? "primary" : "secondary"}
                        compact
                        onClick={() => setSelectedId(user.id)}
                      >
                        {t("viewDetail")}
                      </Button>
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

function VerificationBadge({ verified }: { verified: boolean }) {
  const t = useTranslations("Admin.users");
  return (
    <span
      className={cn(
        "inline-flex border px-2 py-0.5 font-mono text-label-strong uppercase tracking-[0.08em]",
        verified
          ? "border-[var(--ok)] text-[var(--ok)]"
          : "border-[var(--warn)] text-[var(--warn)]",
      )}
    >
      {verified ? t("verified") : t("unverified")}
    </span>
  );
}

function UserDetailPanel({ userId }: { userId: string }) {
  const t = useTranslations("Admin.users");
  const { data, isPending, isError, error, refetch, isFetching } = useAdminUserQuery(userId);
  const sessionExpired = useSessionExpiredRedirect(error);

  if (isPending) return <PageSkeleton label={t("loadingDetail")} embedded />;
  if (isError && sessionExpired) return <PageSkeleton label={t("loadingDetail")} embedded />;
  if (isError && error instanceof ApiError && error.status === 403) {
    return <ForbiddenPanel role="admin" homeHref="/dashboard" embedded />;
  }
  if (isError || !data) {
    return (
      <ErrorState
        headingLevel={3}
        title={t("detailError")}
        description={errorMessage(error, t("loadErrorDescription"))}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );
  }
  return <UserDetailContent user={data.user} />;
}

function UserDetailContent({ user }: { user: AdminUserDetail }) {
  const t = useTranslations("Admin.users");
  const tRbac = useTranslations("Rbac");
  const locale = useLocale();
  const { data: session } = useSessionQuery();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [role, setRole] = useState<UserRole>(user.role);
  const [confirmAction, setConfirmAction] = useState<"deactivate" | "revoke" | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const eligible = user.isVerified && !user.deactivatedAt;
  const updateRole = useUpdateRoleMutation(user.id);
  const deactivate = useDeactivateUserMutation(user.id);
  const reactivate = useReactivateUserMutation(user.id);
  const revokeSessions = useRevokeUserSessionsMutation(user.id);
  const isSelf = session?.id === user.id;

  useEffect(() => {
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView?.({ block: "start" });
  }, []);

  useEffect(() => {
    if (confirmAction) confirmRef.current?.focus();
  }, [confirmAction]);

  async function handleRoleChange() {
    setFeedback(null);
    try {
      await updateRole.mutateAsync(role);
      setFeedback(t("roleUpdated"));
      toast.success(t("roleUpdated"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      const message =
        cause instanceof ApiError && cause.code === "ROLE_NOT_ELIGIBLE"
          ? t("roleNotEligible")
          : errorMessage(cause, t("actionError"));
      setFeedback(message);
      toast.error(message);
    }
  }

  async function handleDeactivate() {
    setConfirmAction(null);
    setFeedback(null);
    try {
      await deactivate.mutateAsync();
      setFeedback(t("userDeactivated"));
      toast.success(t("userDeactivated"), {
        action: {
          label: t("undo"),
          onClick: () => void handleUndoDeactivate(),
        },
      });
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      const message = errorMessage(cause, t("actionError"));
      setFeedback(message);
      toast.error(message);
    }
  }

  async function handleUndoDeactivate() {
    setFeedback(null);
    try {
      await reactivate.mutateAsync();
      setFeedback(t("userReactivated"));
      toast.success(t("userReactivated"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      const message = errorMessage(cause, t("actionError"));
      setFeedback(message);
      toast.error(message);
    }
  }

  async function handleReactivate() {
    setFeedback(null);
    try {
      await reactivate.mutateAsync();
      setFeedback(t("userReactivated"));
      toast.success(t("userReactivated"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      const message = errorMessage(cause, t("actionError"));
      setFeedback(message);
      toast.error(message);
    }
  }

  async function handleRevokeSessions() {
    setConfirmAction(null);
    setFeedback(null);
    try {
      const result = await revokeSessions.mutateAsync();
      const message = t("sessionsRevoked", { count: result.revokedSessions });
      setFeedback(message);
      toast.success(message);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      const message = errorMessage(cause, t("actionError"));
      setFeedback(message);
      toast.error(message);
    }
  }

  return (
    <section aria-labelledby="admin-user-detail" className="panel-elevated grid gap-5 p-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div className="grid gap-1">
          <p className="eyebrow">{t("detailEyebrow")}</p>
          <h3
            id="admin-user-detail"
            ref={headingRef}
            tabIndex={-1}
            className="text-xl font-extrabold uppercase tracking-[-0.02em]"
          >
            {user.displayName || user.username}
          </h3>
          <p className="font-mono text-label-strong text-[var(--muted)] break-all" dir="ltr">
            {user.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.deactivatedAt ? (
            <Button
              compact
              variant="secondary"
              pending={reactivate.isPending}
              pendingLabel={t("reactivating")}
              onClick={() => void handleReactivate()}
            >
              {t("reactivate")}
            </Button>
          ) : confirmAction === "deactivate" ? (
            <>
              <Button
                ref={confirmRef}
                compact
                variant="danger"
                pending={deactivate.isPending}
                pendingLabel={t("deactivating")}
                onClick={() => void handleDeactivate()}
              >
                {t("confirmDeactivate", { user: user.displayName || user.username })}
              </Button>
              <Button compact variant="ghost" onClick={() => setConfirmAction(null)}>
                {t("cancel")}
              </Button>
            </>
          ) : (
            <Button compact variant="danger" onClick={() => setConfirmAction("deactivate")}>
              {t("deactivate")}
            </Button>
          )}
          {confirmAction === "revoke" ? (
            <>
              <Button
                ref={confirmRef}
                compact
                variant="danger"
                pending={revokeSessions.isPending}
                pendingLabel={t("revoking")}
                onClick={() => void handleRevokeSessions()}
              >
                {t("confirmRevokeSessions", { user: user.displayName || user.username })}
              </Button>
              <Button compact variant="ghost" onClick={() => setConfirmAction(null)}>
                {t("cancel")}
              </Button>
            </>
          ) : (
            <Button compact variant="secondary" onClick={() => setConfirmAction("revoke")}>
              {t("revokeSessions")}
            </Button>
          )}
        </div>
      </header>

      <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid gap-1">
          <dt className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
            {t("colRole")}
          </dt>
          <dd>{tRbac(ROLE_KEYS[user.role])}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
            {t("colStatus")}
          </dt>
          <dd>{user.deactivatedAt ? t("deactivated") : t("active")}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
            {t("colVerified")}
          </dt>
          <dd>
            <VerificationBadge verified={user.isVerified} />
          </dd>
        </div>
        <div className="grid gap-1">
          <dt className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
            {t("colCreated")}
          </dt>
          <dd>{formatDate(user.createdAt, undefined, locale)}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
            {t("deactivatedAt")}
          </dt>
          <dd>{formatDate(user.deactivatedAt ?? null, undefined, locale)}</dd>
        </div>
      </dl>

      <div className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface-2)] p-4 sm:grid-cols-[minmax(0,240px)_auto]">
        <SelectField
          label={t("roleChangeLabel")}
          value={role}
          onChange={(value) => setRole(value as UserRole)}
          options={[
            { value: "user", label: tRbac("roleUser") },
            { value: "admin", label: tRbac("roleAdmin") },
            { value: "coach", label: tRbac("roleCoach") },
          ]}
        />
        <Button
          compact
          pending={updateRole.isPending}
          pendingLabel={t("applyingRole")}
          disabled={role === user.role || !eligible}
          onClick={() => void handleRoleChange()}
        >
          {t("applyRole")}
        </Button>
        {!eligible ? (
          <p className="text-xs leading-5 text-[var(--warn)] sm:col-span-2">
            {t("eligibilityHint")}
          </p>
        ) : null}
        {isSelf ? (
          <p className="text-xs leading-5 text-[var(--muted)] sm:col-span-2">{t("selfHint")}</p>
        ) : null}
        {feedback ? (
          <p role="status" className="text-xs text-[var(--text-2)] sm:col-span-2">
            {feedback}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <LinkList
          title={t("linkedStudents")}
          empty={t("noLinkedStudents")}
          users={user.coachLinks.students}
        />
        <LinkList
          title={t("linkedCoaches")}
          empty={t("noLinkedCoaches")}
          users={user.coachLinks.coaches}
        />
      </div>
    </section>
  );
}

function LinkList({ title, empty, users }: { title: string; empty: string; users: AdminUser[] }) {
  return (
    <div className="grid content-start gap-2 border border-[var(--line)] p-4">
      <p className="eyebrow">{title}</p>
      {users.length === 0 ? (
        <p className="text-sm text-[var(--text-2)]">{empty}</p>
      ) : (
        <ul className="grid gap-2" role="list">
          {users.map((user) => (
            <li key={user.id} className="font-mono text-label-strong text-[var(--text-2)]">
              <span className="text-[var(--text)]">{user.username}</span>{" "}
              <span dir="ltr">{user.email}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
