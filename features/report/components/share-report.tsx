"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/utils";
import { createAnalysisShare, revokeAnalysisShare } from "../api";

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  if (!copied) throw new Error("copy failed");
}

export function ShareReport({ analysisId }: { analysisId: string }) {
  const t = useTranslations("ReportExtra.share");
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState<"create" | "copy" | "revoke" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const publicUrl =
    token === null
      ? null
      : `${typeof window === "undefined" ? "" : window.location.origin}/shared/${token}`;

  async function handleCreate() {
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
    } finally {
      setBusy(null);
    }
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
    } catch (cause) {
      const message = errorMessage(cause, t("copyError"));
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
      setStatus(t("revoked"));
      toast.success(t("revoked"));
    } catch (cause) {
      const message = errorMessage(cause, t("revokeError"));
      setError(message);
      toast.error(message);
    } finally {
      setBusy(null);
    }
  }

  const panelId = `share-report-${analysisId}`;
  const titleId = `${panelId}-title`;
  return (
    <>
      <Button
        compact
        variant="secondary"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        {t("button")}
      </Button>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-labelledby={titleId}
          className="order-last grid basis-full gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-4 shadow-[4px_4px_0_var(--shadow-color)]"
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
              onClick={() => setOpen(false)}
              aria-label={t("closeLabel")}
              className="min-h-8 px-2"
            >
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
                onClick={() => void handleCreate()}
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
                <Button
                  compact
                  disabled={busy !== null}
                  pending={busy === "copy"}
                  onClick={() => void handleCopy()}
                >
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
