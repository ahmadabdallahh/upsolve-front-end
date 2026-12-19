"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { AnalysisHistoryItem, AnalysisStatus } from "@/lib/api/contracts";
import { cn, errorMessage, formatDate } from "@/lib/utils";
import { ApiError } from "@/lib/api/client";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { useDeleteAnalysisMutation } from "../hooks";

const STATUS_BADGE: Record<AnalysisStatus, string> = {
  pending: "border-[var(--line-2)] text-[var(--text-2)]",
  processing: "border-[var(--accent)] text-[var(--accent)]",
  completed: "border-[var(--ok)] text-[var(--ok)]",
  failed: "border-[var(--danger)] text-[var(--danger)]",
  cancelled: "border-[var(--warn)] text-[var(--warn)]",
};

const STATUS_KEYS: Record<AnalysisStatus, "statusPending" | "statusProcessing" | "statusCompleted" | "statusFailed" | "statusCancelled"> = {
  pending: "statusPending",
  processing: "statusProcessing",
  completed: "statusCompleted",
  failed: "statusFailed",
  cancelled: "statusCancelled",
};

export function AnalysisHistoryItem({ item }: { item: AnalysisHistoryItem }) {
  const t = useTranslations("Analysis.historyItem");
  const locale = useLocale();
  const linkLabel = item.status === "completed" ? t("viewReport") : t("viewStatus");
  const [confirming, setConfirming] = useState(false);
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const deleteMutation = useDeleteAnalysisMutation();

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(item.id);
      toast.success(t("removed"));
      setConfirming(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setAuthError(error);
      toast.error(errorMessage(error, t("removeError")));
      setConfirming(false);
    }
  }

  return (
    <li className="flex flex-col gap-4 border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--line-2)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="grid min-w-0 gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="break-all text-lg font-bold leading-tight">{item.codeforcesUsername}</h3>
          <span
            className={cn(
              "inline-flex border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]",
              STATUS_BADGE[item.status],
            )}
          >
            {t(STATUS_KEYS[item.status])}
          </span>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--muted)]">
          {t("created")}{" "}
          <time dir="ltr" dateTime={item.createdAt}>{formatDate(item.createdAt, undefined, locale)}</time>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {item.status !== "processing" && !confirming ? (
          <Button
            variant="danger"
            compact
            onClick={() => setConfirming(true)}
            aria-label={t("removeAria", { handle: item.codeforcesUsername })}
          >
            {t("remove")}
          </Button>
        ) : null}
        {confirming ? (
          <>
            <Button
              variant="danger"
              compact
              pending={deleteMutation.isPending}
              pendingLabel={t("removing")}
              onClick={() => void handleDelete()}
            >
              {t("confirmDelete")}
            </Button>
            <Button
              variant="secondary"
              compact
              disabled={deleteMutation.isPending}
              onClick={() => setConfirming(false)}
            >
              {t("cancel")}
            </Button>
          </>
        ) : null}
        <Link
          href={`/reports/${encodeURIComponent(item.id)}`}
          aria-label={t("linkAria", { label: linkLabel, handle: item.codeforcesUsername })}
          className="inline-flex h-10 shrink-0 items-center justify-center border border-[var(--line-2)] bg-[var(--bg)] px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text)] transition hover:-translate-y-0.5 hover:bg-[var(--text)] hover:text-[var(--bg)]"
        >
          {linkLabel}
        </Link>
      </div>
    </li>
  );
}
