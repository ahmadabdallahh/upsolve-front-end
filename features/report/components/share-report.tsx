"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSessionQuery } from "@/features/auth/hooks";
import { ApiError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { errorMessage } from "@/lib/utils";
import { createAnalysisShare, revokeAnalysisShare } from "../api";
import { copyText, handleDialogKeyDown } from "./share-report-utils";

export function ShareReport({ analysisId }: { analysisId: string }) {
  const t = useTranslations("ReportExtra.share");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { refetch: refetchSession } = useSessionQuery();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState<"create" | "copy" | "revoke" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) =>
      handleDialogKeyDown(event, dialogRef.current, () => setOpen(false));
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); triggerRef.current?.focus(); };
  }, [open]);

  const publicUrl =
    token === null
      ? null
      : `${typeof window === "undefined" ? "" : window.location.origin}/shared/${token}`;

  function handleUnauthorized(cause: unknown) {
    if (cause instanceof ApiError && cause.status === 401) {
      void refetchSession();
      router.replace("/login");
    }
  }

  async function loadShare() {
    setBusy("create");
    setError(null);
    setStatus(null);
    try {
      const share = await createAnalysisShare(analysisId);
      setToken(share.token);
    } catch (cause) {
      const message = errorMessage(cause, t("createError"));
      setError(message);
      toast.error(message);
      handleUnauthorized(cause);
    } finally {
      setBusy(null);
    }
  }

  function toggleOpen(event: MouseEvent<HTMLButtonElement>) {
    if (open) {
      setOpen(false);
      return;
    }
    triggerRef.current = event.currentTarget;
    setOpen(true);
    setError(null);
    setStatus(null);
    if (token === null) void loadShare();
  }

  async function handleCopy() {
    if (!publicUrl) return;
    setBusy("copy");
    setError(null);
    setStatus(null);
    try {
      await copyText(publicUrl);
      setStatus(t("copied"));
      toast.success(t("copied"));
    } catch {
      const message = t("copyError");
      setError(message);
      toast.error(message);
    } finally {
      setBusy(null);
    }
  }

  async function handleRevoke() {
    setBusy("revoke");
    setError(null);
    setStatus(null);
    try {
      await revokeAnalysisShare(analysisId);
      setToken(null);
      queryClient.removeQueries({ queryKey: queryKeys.sharedReports });
      setStatus(t("revoked"));
      toast.success(t("revoked"));
    } catch (cause) {
      const message = errorMessage(cause, t("revokeError"));
      setError(message);
      toast.error(message);
      handleUnauthorized(cause);
    } finally {
      setBusy(null);
    }
  }

  const panelId = `share-report-${analysisId}`;
  const titleId = `${panelId}-title`;
  return (
    <>
      <Button compact variant="secondary" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={toggleOpen}>
        {t("button")}
      </Button>

      {open ? (
        <div
          id={panelId}
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="order-last grid basis-full gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-4 shadow-[4px_4px_0_var(--shadow-color)] outline-none focus:border-[var(--accent)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="grid gap-1">
              <h3 id={titleId} className="text-sm font-extrabold uppercase tracking-[0.04em]">
                {t("title")}
              </h3>
              <p className="text-xs leading-5 text-[var(--text-2)]">{t("description")}</p>
            </div>
            <Button compact variant="ghost" onClick={() => setOpen(false)} aria-label={t("closeLabel")} className="min-h-8 px-2">
              ×
            </Button>
          </div>

          {token === null ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                compact
                disabled={busy !== null}
                pending={busy === "create"}
                pendingLabel={t("creating")}
                onClick={() => void loadShare()}
              >
                {t("create")}
              </Button>
            </div>
          ) : (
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
                className="h-10 w-full min-w-0 flex-1 border border-[var(--line-2)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
              />
              <div className="flex flex-wrap gap-2">
                <Button compact disabled={busy !== null} pending={busy === "copy"} onClick={() => void handleCopy()}>
                  {t("copy")}
                </Button>
                <Button
                  compact
                  variant="danger"
                  disabled={busy !== null}
                  pending={busy === "revoke"}
                  pendingLabel={t("revoking")}
                  onClick={() => void handleRevoke()}
                >
                  {t("revoke")}
                </Button>
              </div>
            </div>
          )}

          {error ? <p role="alert" className="text-xs text-[var(--danger)]">{error}</p> : null}
          {status ? <p role="status" className="text-xs text-[var(--ok)]">{status}</p> : null}
        </div>
      ) : null}
    </>
  );
}
