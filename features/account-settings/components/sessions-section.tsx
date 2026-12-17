"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { resetCsrfToken } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { errorMessage } from "@/lib/utils";
import { formatTimestamp } from "../helpers";
import { useActivityQuery, useRevokeOtherSessionsMutation, useRevokeSessionMutation, useSessionsQuery } from "../hooks";
import { FormSection } from "./fields";

export function SessionsSection() {
  return (
    <div className="grid gap-5">
      <SessionsPanel />
      <ActivityPanel />
    </div>
  );
}

function SessionsPanel() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isPending, isError, error, refetch, isFetching } = useSessionsQuery();
  const revokeOthers = useRevokeOtherSessionsMutation();
  const revokeOne = useRevokeSessionMutation();

  async function handleRevoke(id: string, current: boolean) {
    try {
      await revokeOne.mutateAsync(id);
      toast.success(current ? "This session was signed out." : "Session revoked.");
      if (current) {
        resetCsrfToken();
        queryClient.removeQueries({ queryKey: queryKeys.session });
        router.replace("/");
      }
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not revoke that session."));
    }
  }

  async function handleRevokeOthers() {
    try {
      const result = await revokeOthers.mutateAsync();
      toast.success(`Signed out ${result.revoked} other session${result.revoked === 1 ? "" : "s"}.`);
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not sign out other sessions."));
    }
  }

  if (isPending) return <div role="status" aria-label="Loading sessions"><Skeleton className="h-48 w-full" /></div>;
  if (isError || !data) {
    return <ErrorState title="Could not load sessions" description={error instanceof Error ? error.message : "Please try again."} onRetry={() => void refetch()} pending={isFetching} />;
  }

  return (
    <FormSection title="Active sessions" description="Devices with a valid session for this account." action={
      <Button variant="secondary" compact pending={revokeOthers.isPending} pendingLabel="Signing out" onClick={() => void handleRevokeOthers()}>Sign out other sessions</Button>
    }>
      {data.sessions.length === 0 ? (
        <p className="text-sm text-[var(--muted)]" role="status">No active sessions.</p>
      ) : (
        <ul className="grid gap-2" role="list">
          {data.sessions.map((session) => (
            <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 border border-[var(--line)] bg-[var(--surface-2)] p-3">
              <div className="grid min-w-0 gap-0.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-2)]">
                  {session.current ? "This device" : session.id.slice(0, 8)}
                </p>
                <p className="break-words text-xs text-[var(--muted)]">
                  {session.ip ?? "Unknown IP"} · {session.userAgent ?? "Unknown device"}
                </p>
                <p className="text-xs text-[var(--muted)]">Last seen {formatTimestamp(session.lastSeenAt)}</p>
              </div>
              <Button
                compact
                variant={session.current ? "secondary" : "danger"}
                pending={revokeOne.isPending}
                pendingLabel="Revoking"
                onClick={() => void handleRevoke(session.id, session.current)}
              >
                {session.current ? "Sign out here" : "Revoke"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </FormSection>
  );
}

function ActivityPanel() {
  const { data, isPending, isError, error, refetch, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage } = useActivityQuery();
  const events = data?.pages.flatMap((page) => page.events) ?? [];

  if (isPending) return <div role="status" aria-label="Loading activity"><Skeleton className="h-48 w-full" /></div>;
  if (isError && events.length === 0) {
    return <ErrorState title="Could not load activity" description={error instanceof Error ? error.message : "Please try again."} onRetry={() => void refetch()} pending={isFetching} />;
  }

  return (
    <FormSection title="Security activity" description="Recent sign-ins and account changes, newest first.">
      {events.length === 0 ? (
        <p className="text-sm text-[var(--muted)]" role="status">No security events yet.</p>
      ) : (
        <ul className="grid gap-2" role="list">
          {events.map((event) => (
            <li key={event.id} className="grid min-w-0 gap-0.5 border-b border-[var(--line)] pb-2 last:border-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-2)]">{event.event.replace(/_/g, " ")}</p>
              <p className="break-words text-xs text-[var(--muted)]">{formatTimestamp(event.createdAt)} · {event.ip ?? "Unknown IP"} · {event.userAgent ?? "Unknown device"}</p>
            </li>
          ))}
        </ul>
      )}
      {isError ? <p role="alert" className="text-xs text-[var(--danger)]">{error instanceof Error ? error.message : "Could not load more activity."}</p> : null}
      {hasNextPage ? (
        <div><Button variant="secondary" compact pending={isFetchingNextPage} pendingLabel="Loading" disabled={isFetching} onClick={() => void fetchNextPage()}>Load more</Button></div>
      ) : null}
    </FormSection>
  );
}
