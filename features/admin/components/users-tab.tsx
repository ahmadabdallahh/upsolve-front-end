"use client";

import { useTranslations } from "next-intl";
import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { SelectField } from "@/features/account-settings/components/fields";
import { useSessionQuery } from "@/features/auth/hooks";
import type { AdminUser, AdminUserDetail, UserRole } from "@/lib/api/contracts";
import { cn, errorMessage, formatDate } from "@/lib/utils";
import { uniqueById } from "@/features/rbac/helpers";
import {
  useAdminUserQuery,
  useAdminUsersInfiniteQuery,
  useDeactivateUserMutation,
  useReactivateUserMutation,
  useRevokeUserSessionsMutation,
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
  const [draft, setDraft] = useState<UserFilters>({ query: "", role: "", status: "" });
  const [filters, setFilters] = useState<UserFilters>({ query: "", role: "", status: "" });
  const [selectedId, setSelectedId] = useState("");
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

  const users = uniqueById((data?.pages ?? []).flatMap((page) => page.users));

  function submit(event: FormEvent) {
    event.preventDefault();
    setFilters({ ...draft, query: draft.query.trim() });
  }

  function reset() {
    setDraft({ query: "", role: "", status: "" });
    setFilters({ query: "", role: "", status: "" });
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h2 className="text-2xl font-extrabold uppercase tracking-[-0.02em]">{t("title")}</h2>
        <p className="text-sm leading-6 text-[var(--text-2)]">{t("description")}</p>
      </header>

      <form onSubmit={submit} className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-2 sm:col-span-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">{t("searchLabel")}</span>
          <input
            value={draft.query}
            onChange={(event) => setDraft((current) => ({ ...current, query: event.target.value }))}
            placeholder={t("searchPlaceholder")}
            className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 text-sm outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
          />
        </label>
        <SelectField
          label={t("roleLabel")}
          value={draft.role}
          onChange={(value) => setDraft((current) => ({ ...current, role: value as UserFilters["role"] }))}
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
          onChange={(value) => setDraft((current) => ({ ...current, status: value as UserFilters["status"] }))}
          options={[
            { value: "", label: t("allStatuses") },
            { value: "active", label: t("active") },
            { value: "deactivated", label: t("deactivated") },
          ]}
        />
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
          <Button type="submit" compact>{t("search")}</Button>
          <Button type="button" variant="secondary" compact onClick={reset}>{t("reset")}</Button>
        </div>
      </form>

      {isPending ? (
        <div className="grid gap-3" role="status" aria-label={t("loading")}>
          <span className="sr-only">{t("loading")}</span>
          <PageSkeleton label={t("loading")} />
        </div>
      ) : isError ? (
        <ErrorState
          title={t("loadError")}
          description={errorMessage(error, t("loadErrorDescription"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      ) : users.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <div className="overflow-x-auto border border-[var(--line)]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-[var(--surface-2)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-2)]">
                <tr>
                  <th className="px-3 py-3">{t("colUser")}</th>
                  <th className="px-3 py-3">{t("colEmail")}</th>
                  <th className="px-3 py-3">{t("colRole")}</th>
                  <th className="px-3 py-3">{t("colStatus")}</th>
                  <th className="px-3 py-3">{t("colCreated")}</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-t border-[var(--line)] align-top">
                    <td className="px-3 py-3">
                      <p className="font-semibold">{user.displayName || user.username}</p>
                      <p className="font-mono text-[11px] text-[var(--muted)]" dir="ltr">@{user.username}</p>
                    </td>
                    <td className="px-3 py-3 break-all" dir="ltr">{user.email}</td>
                    <td className="px-3 py-3">{tRbac(ROLE_KEYS[user.role])}</td>
                    <td className="px-3 py-3">
                      <span className={cn("inline-flex border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]", user.deactivatedAt ? "border-[var(--danger)] text-[var(--danger)]" : "border-[var(--ok)] text-[var(--ok)]")}>
                        {user.deactivatedAt ? t("deactivated") : t("active")}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap font-mono text-[11px] text-[var(--text-2)]">{formatDate(user.createdAt)}</td>
                    <td className="px-3 py-3">
                      <Button variant={selectedId === user.id ? "primary" : "secondary"} compact onClick={() => setSelectedId(user.id)}>
                        {t("viewDetail")}
                      </Button>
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

      {selectedId ? <UserDetailPanel key={selectedId} userId={selectedId} /> : null}
    </div>
  );
}

function UserDetailPanel({ userId }: { userId: string }) {
  const t = useTranslations("Admin.users");
  const { data, isPending, isError, error, refetch, isFetching } = useAdminUserQuery(userId);

  if (isPending) return <PageSkeleton label={t("loadingDetail")} />;
  if (isError || !data) {
    return (
      <ErrorState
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
  const { data: session } = useSessionQuery();
  const [role, setRole] = useState<UserRole>(user.role);
  const updateRole = useUpdateRoleMutation(user.id);
  const deactivate = useDeactivateUserMutation(user.id);
  const reactivate = useReactivateUserMutation(user.id);
  const revokeSessions = useRevokeUserSessionsMutation(user.id);
  const isSelf = session?.id === user.id;

  async function handleRoleChange() {
    try {
      await updateRole.mutateAsync(role);
      toast.success(t("roleUpdated"));
    } catch (cause) {
      toast.error(errorMessage(cause, t("actionError")));
    }
  }

  async function handleDeactivate() {
    try {
      await deactivate.mutateAsync();
      toast.success(t("userDeactivated"));
    } catch (cause) {
      toast.error(errorMessage(cause, t("actionError")));
    }
  }

  async function handleReactivate() {
    try {
      await reactivate.mutateAsync();
      toast.success(t("userReactivated"));
    } catch (cause) {
      toast.error(errorMessage(cause, t("actionError")));
    }
  }

  async function handleRevokeSessions() {
    try {
      const result = await revokeSessions.mutateAsync();
      toast.success(t("sessionsRevoked", { count: result.revokedSessions }));
    } catch (cause) {
      toast.error(errorMessage(cause, t("actionError")));
    }
  }

  return (
    <section aria-labelledby="admin-user-detail" className="panel-elevated grid gap-5 p-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div className="grid gap-1">
          <p className="eyebrow">{t("detailEyebrow")}</p>
          <h3 id="admin-user-detail" className="text-xl font-extrabold uppercase tracking-[-0.02em]">
            {user.displayName || user.username}
          </h3>
          <p className="font-mono text-[11px] text-[var(--muted)] break-all" dir="ltr">{user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.deactivatedAt ? (
            <Button compact variant="secondary" pending={reactivate.isPending} pendingLabel={t("reactivating")} onClick={() => void handleReactivate()}>
              {t("reactivate")}
            </Button>
          ) : (
            <Button compact variant="danger" pending={deactivate.isPending} pendingLabel={t("deactivating")} onClick={() => void handleDeactivate()}>
              {t("deactivate")}
            </Button>
          )}
          <Button compact variant="secondary" pending={revokeSessions.isPending} pendingLabel={t("revoking")} onClick={() => void handleRevokeSessions()}>
            {t("revokeSessions")}
          </Button>
        </div>
      </header>

      <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid gap-1">
          <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("colRole")}</dt>
          <dd>{tRbac(ROLE_KEYS[user.role])}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("colStatus")}</dt>
          <dd>{user.deactivatedAt ? t("deactivated") : t("active")}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("colCreated")}</dt>
          <dd>{formatDate(user.createdAt)}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("deactivatedAt")}</dt>
          <dd>{formatDate(user.deactivatedAt ?? null)}</dd>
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
        <Button compact pending={updateRole.isPending} pendingLabel={t("applyingRole")} disabled={role === user.role} onClick={() => void handleRoleChange()}>
          {t("applyRole")}
        </Button>
        {isSelf ? <p className="text-xs leading-5 text-[var(--muted)] sm:col-span-2">{t("selfHint")}</p> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <LinkList title={t("linkedStudents")} empty={t("noLinkedStudents")} users={user.coachLinks.students} />
        <LinkList title={t("linkedCoaches")} empty={t("noLinkedCoaches")} users={user.coachLinks.coaches} />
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
            <li key={user.id} className="font-mono text-[11px] text-[var(--text-2)]">
              <span className="text-[var(--text)]">{user.username}</span> <span dir="ltr">{user.email}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
