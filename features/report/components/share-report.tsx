"use client";

import { type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSessionQuery } from "@/features/auth/hooks";
import { ApiError } from "@/lib/api/client";
import { currentPathWithSearch, loginPath } from "@/lib/return-to";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDate, errorMessage } from "@/lib/utils";
import { createAnalysisShare, getAnalysisShare, revokeAnalysisShare } from "../api";
import type { AnalysisShare } from "@/lib/api/contracts";
import { copyText } from "./share-report-utils";

export function ShareReport({ analysisId }: { analysisId: string }) {
  const t = useTranslations("ReportExtra.share");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { refetch: refetchSession } = useSessionQuery();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);
  const [open, setOpen] = useState(false);
  const [share, setShare] = useState<AnalysisShare | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"create" | "copy" | "revoke" | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const actionsDisabled = loading || busy !== null;

  const closePanel = useCallback(() => {
    requestIdRef.current += 1;
    setOpen(false);
    setLoading(false);
    setBusy(null);
    setConfirmRevoke(false);
  }, []);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePanel();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closePanel, open]);

  const publicUrl =
    share === null
      ? null
      : `${typeof window === "undefined" ? "" : window.location.origin}/shared/${share.token}`;

  function handleUnauthorized(cause: unknown) {
    if (cause instanceof ApiError && cause.status === 401) {
      void refetchSession();
      router.replace(loginPath(currentPathWithSearch(), "expired"));
    }
  }

  async function loadShareState() {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setLoadError(null);
    try {
      const result = await getAnalysisShare(analysisId);
      if (requestIdRef.current !== requestId) return;
      setShare(result.share);
    } catch (cause) {
      if (requestIdRef.current !== requestId) return;
      setLoadError(errorMessage(cause, t("loadError")));
      handleUnauthorized(cause);
    } finally {
      if (requestIdRef.current === requestId) setLoading(false);
    }
  }

  async function handleCreate() {
    if (actionsDisabled) return;
    const requestId = ++requestIdRef.current;
    setBusy("create");
    setError(null);
    setStatus(null);
    try {
      const created = await createAnalysisShare(analysisId);
      if (requestIdRef.current !== requestId) return;
      setShare(created);
    } catch (cause) {
      if (requestIdRef.current !== requestId) return;
      setError(errorMessage(cause, t("createError")));
      handleUnauthorized(cause);
    } finally {
      if (requestIdRef.current === requestId) setBusy(null);
    }
  }

  function toggleOpen(event: MouseEvent<HTMLButtonElement>) {
    if (open) {
      closePanel();
      return;
    }
    triggerRef.current = event.currentTarget;
    setOpen(true);
    setShare(null);
    setError(null);
    setStatus(null);
    setLoadError(null);
    setBusy(null);
    setConfirmRevoke(false);
    void loadShareState();
    window.setTimeout(() => panelRef.current?.focus(), 0);
  }

  async function handleCopy() {
    if (!publicUrl || actionsDisabled) return;
    const requestId = ++requestIdRef.current;
    setBusy("copy");
    setError(null);
    setStatus(null);
    try {
      await copyText(publicUrl);
      if (requestIdRef.current !== requestId) return;
      setStatus(t("copied"));
    } catch {
      if (requestIdRef.current !== requestId) return;
      setError(t("copyError"));
    } finally {
      if (requestIdRef.current === requestId) setBusy(null);
    }
  }

  async function handleRevoke() {
    if (actionsDisabled) return;
    const requestId = ++requestIdRef.current;
    setBusy("revoke");
    setConfirmRevoke(false);
    setError(null);
    setStatus(null);
    try {
      await revokeAnalysisShare(analysisId);
      // Revoke wins over any load/create that was in flight before it finished.
      requestIdRef.current += 1;
      setShare(null);
      setLoading(false);
      setBusy(null);
      queryClient.removeQueries({ queryKey: queryKeys.sharedReports });
      setStatus(t("revoked"));
      toast.success(t("revoked"));
    } catch (cause) {
      if (requestIdRef.current !== requestId) return;
      setError(errorMessage(cause, t("revokeError")));
      handleUnauthorized(cause);
    } finally {
      if (requestIdRef.current === requestId) setBusy(null);
    }
  }

  const panelId = `share-report-${analysisId}`;
  const titleId = `${panelId}-title`;
  const badgeMarkdown = publicUrl
    ? `[![Upsolve report](${typeof window === "undefined" ? "" : window.location.origin}/badge.svg)](${publicUrl})`
    : null;
  const expiry = share?.expiresAt
    ? t("expiresOn", { date: formatDate(share.expiresAt) })
    : t("noExpiry");
  return (
    <>
      <Button
        ref={triggerRef}
        compact
        variant="secondary"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={toggleOpen}
      >
        {t("button")}
      </Button>

      {open ? (
        <div
          id={panelId}
          ref={panelRef}
          tabIndex={-1}
          role="region"
          aria-labelledby={titleId}
          className="order-last grid basis-full gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-4 shadow-card-sm outline-none focus:border-[var(--accent)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="grid gap-1">
              <h3 id={titleId} className="text-sm font-extrabold uppercase tracking-[0.04em]">
                {t("title")}
              </h3>
              <p className="text-xs leading-5 text-[var(--text-2)]">{t("description")}</p>
            </div>
            <Button
              compact
              variant="ghost"
              onClick={() => {
                closePanel();
                triggerRef.current?.focus();
              }}
              aria-label={t("closeLabel")}
              className="min-h-control min-w-control px-2"
            >
              ×
            </Button>
          </div>

          {loading ? (
            <p role="status" className="text-xs leading-5 text-[var(--text-2)]">
              {t("loading")}
            </p>
          ) : loadError ? (
            <div className="flex flex-wrap items-center gap-2">
              <p role="alert" className="text-xs leading-5 text-[var(--danger)]">
                {loadError}
              </p>
              <Button
                compact
                variant="secondary"
                disabled={actionsDisabled}
                onClick={() => void loadShareState()}
              >
                {t("retry")}
              </Button>
            </div>
          ) : share === null ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs leading-5 text-[var(--text-2)]">{t("notSharedYet")}</p>
              <Button
                compact
                disabled={actionsDisabled}
                pending={busy === "create"}
                pendingLabel={t("creating")}
                onClick={() => void handleCreate()}
              >
                {t("create")}
              </Button>
            </div>
          ) : (
            <div className="grid gap-3">
              <div className="grid gap-3 sm:flex sm:items-center">
                <label htmlFor={`${panelId}-link`} className="sr-only">
                  {t("publicLinkLabel")}
                </label>
                <input
                  id={`${panelId}-link`}
                  readOnly
                  value={publicUrl ?? ""}
                  onFocus={(event) => event.target.select()}
                  dir="ltr"
                  className="h-11 w-full min-w-0 flex-1 border border-[var(--line-2)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    compact
                    disabled={actionsDisabled}
                    pending={busy === "copy"}
                    onClick={() => void handleCopy()}
                  >
                    {t("copy")}
                  </Button>
                  {confirmRevoke ? (
                    <>
                      <Button
                        compact
                        variant="danger"
                        disabled={actionsDisabled}
                        pending={busy === "revoke"}
                        pendingLabel={t("revoking")}
                        onClick={() => void handleRevoke()}
                      >
                        {t("confirmRevoke")}
                      </Button>
                      <Button
                        compact
                        variant="ghost"
                        disabled={actionsDisabled}
                        onClick={() => setConfirmRevoke(false)}
                      >
                        {t("cancel")}
                      </Button>
                    </>
                  ) : (
                    <Button
                      compact
                      variant="danger"
                      disabled={actionsDisabled}
                      onClick={() => setConfirmRevoke(true)}
                    >
                      {t("revoke")}
                    </Button>
                  )}
                </div>
              </div>
              <p className="font-mono text-label text-[var(--muted)]">
                {t("createdOn", { date: formatDate(share.createdAt) })} · {expiry}
              </p>
              {badgeMarkdown ? (
                <div className="grid gap-1">
                  <p className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
                    {t("badgeLabel")}
                  </p>
                  <code
                    dir="ltr"
                    className="block break-all border border-[var(--line)] bg-[var(--bg)] p-2 font-mono text-label"
                  >
                    {badgeMarkdown}
                  </code>
                </div>
              ) : null}
            </div>
          )}

          {error ? (
            <p role="alert" className="text-xs text-[var(--danger)]">
              {error}
            </p>
          ) : null}
          {status ? (
            <p role="status" className="text-xs text-[var(--ok)]">
              {status}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
