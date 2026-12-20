"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { ApiError, resetCsrfToken } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { errorMessage } from "@/lib/utils";
import { describeDevice, formatTimestamp, maskIp } from "../helpers";
import {
  useActivityQuery,
  useRevokeOtherSessionsMutation,
  useRevokeSessionMutation,
  useSessionsQuery,
} from "../hooks";
import { FormSection } from "./fields";

export function SessionsSection() {
  return (
    <div className="grid gap-5">
      <SessionsPanel />
      <ActivityPanel />
    </div>
  );
}

const EVENT_KEYS: Record<string, string> = {
  signup: "events.signup",
  login: "events.login",
  login_failed: "events.login_failed",
  logout: "events.logout",
  password_changed: "events.password_changed",
  email_change_requested: "events.email_change_requested",
  email_changed: "events.email_changed",
  account_deactivated: "events.account_deactivated",
  account_reactivated: "events.account_reactivated",
  account_deleted: "events.account_deleted",
  session_revoked: "events.session_revoked",
  sessions_revoked: "events.sessions_revoked",
};

function SessionsPanel() {
  const t = useTranslations("Settings.sessions");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isPending, isError, error, refetch, isFetching } = useSessionsQuery();
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const revokeOthers = useRevokeOtherSessionsMutation();
  const revokeOne = useRevokeSessionMutation();

  async function handleRevoke(id: string, current: boolean) {
    try {
      await revokeOne.mutateAsync(id);
      toast.success(current ? t("currentSignedOut") : t("revoked"));
      if (current) {
        resetCsrfToken();
        queryClient.removeQueries({ queryKey: queryKeys.session });
        router.replace("/");
      }
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("revokeError")));
    }
  }

  async function handleRevokeOthers() {
    try {
      const result = await revokeOthers.mutateAsync();
      toast.success(t("signedOutOthers", { count: result.revoked }));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("othersError")));
    }
  }

  if (isPending || (isError && sessionExpired))
    return (
      <div role="status" aria-label={t("loading")}>
        <Skeleton className="h-48 w-full" />
      </div>
    );
  if (isError || !data) {
    return (
      <ErrorState
        title={t("loadError")}
        description={errorMessage(error, tCommon("pleaseTryAgain"))}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );
  }

  return (
    <FormSection
      title={t("activeTitle")}
      description={t("activeDescription")}
      action={
        <Button
          variant="secondary"
          compact
          pending={revokeOthers.isPending}
          pendingLabel={t("signingOut")}
          onClick={() => void handleRevokeOthers()}
        >
          {t("signOutOthers")}
        </Button>
      }
    >
      {data.sessions.length === 0 ? (
        <p className="text-sm text-[var(--muted)]" role="status">
          {t("noSessions")}
        </p>
      ) : (
        <ul className="grid gap-2" role="list">
          {data.sessions.map((session) => {
            const device = describeDevice(session.userAgent);
            const ip = maskIp(session.ip);
            return (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 border border-[var(--line)] bg-[var(--surface-2)] p-3"
              >
                <div className="grid min-w-0 gap-0.5">
                  <p className="font-mono text-label-strong uppercase tracking-[0.06em] text-[var(--text-2)]">
                    {session.current ? t("thisDevice") : (device ?? t("otherDevice"))}
                  </p>
                  <p className="break-words text-xs text-[var(--muted)]">
                    {session.current && device ? `${device} · ` : null}
                    {t("lastSeen", { time: formatTimestamp(session.lastSeenAt, locale) })}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {ip ? t("ipLabel", { ip }) : t("unknownIp")}
                  </p>
                </div>
                <Button
                  compact
                  variant={session.current ? "secondary" : "danger"}
                  pending={revokeOne.isPending}
                  pendingLabel={t("revoking")}
                  onClick={() => void handleRevoke(session.id, session.current)}
                >
                  {session.current ? t("signOutHere") : t("revoke")}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </FormSection>
  );
}

function ActivityPanel() {
  const t = useTranslations("Settings.sessions");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useActivityQuery();
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);
  const events = data?.pages.flatMap((page) => page.events) ?? [];

  if (isPending || (isError && sessionExpired))
    return (
      <div role="status" aria-label={t("loadingActivity")}>
        <Skeleton className="h-48 w-full" />
      </div>
    );
  if (isError && events.length === 0) {
    return (
      <ErrorState
        headingLevel={3}
        title={t("loadActivityError")}
        description={errorMessage(error, tCommon("pleaseTryAgain"))}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );
  }

  return (
    <FormSection title={t("activityTitle")} description={t("activityDescription")}>
      {events.length === 0 ? (
        <p className="text-sm text-[var(--muted)]" role="status">
          {t("noEvents")}
        </p>
      ) : (
        <ul className="grid gap-2" role="list">
          {events.map((event) => (
            <li
              key={event.id}
              className="grid min-w-0 gap-0.5 border-b border-[var(--line)] pb-2 last:border-0"
            >
              <p className="font-mono text-label-strong uppercase tracking-[0.06em] text-[var(--text-2)]">
                {EVENT_KEYS[event.event] ? t(EVENT_KEYS[event.event]) : event.event}
              </p>
              <p className="break-words text-xs text-[var(--muted)]">
                <span dir="ltr">{formatTimestamp(event.createdAt, locale)}</span> ·{" "}
                {describeDevice(event.userAgent) ?? t("unknownDevice")} ·{" "}
                {maskIp(event.ip) ? t("ipLabel", { ip: maskIp(event.ip) ?? "" }) : t("unknownIp")}
              </p>
            </li>
          ))}
        </ul>
      )}
      {isError ? (
        <p role="alert" className="text-xs text-[var(--danger)]">
          {errorMessage(error, t("loadMoreError"))}
        </p>
      ) : null}
      {hasNextPage ? (
        <div>
          <Button
            variant="secondary"
            compact
            pending={isFetchingNextPage}
            pendingLabel={t("loadingMore")}
            disabled={isFetching}
            onClick={() => void fetchNextPage()}
          >
            {t("loadMore")}
          </Button>
        </div>
      ) : null}
    </FormSection>
  );
}
