"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, buttonStyles } from "@/components/ui/button";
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

const STATUS_KEYS: Record<
  AnalysisStatus,
  "statusPending" | "statusProcessing" | "statusCompleted" | "statusFailed" | "statusCancelled"
> = {
  pending: "statusPending",
  processing: "statusProcessing",
  completed: "statusCompleted",
  failed: "statusFailed",
  cancelled: "statusCancelled",
};

export function AnalysisHistoryItem({
  item,
  selected = false,
  onSelectChange,
  selectDisabled = false,
}: {
  item: AnalysisHistoryItem;
  selected?: boolean;
  onSelectChange?: (selected: boolean) => void;
  selectDisabled?: boolean;
}) {
  const t = useTranslations("Analysis.historyItem");
  const locale = useLocale();
  const linkLabel = item.status === "completed" ? t("viewReport") : t("viewStatus");
  const [confirming, setConfirming] = useState(false);
  const [authError, setAuthError] = useState<unknown>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const undoTimerRef = useRef<number | null>(null);
  useSessionExpiredRedirect(authError);
  const deleteMutation = useDeleteAnalysisMutation();

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  useEffect(
    () => () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    },
    [],
  );

  async function commitDelete() {
    try {
      await deleteMutation.mutateAsync(item.id);
      setConfirming(false);
      document.getElementById("history-heading")?.focus();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setAuthError(error);
      toast.error(errorMessage(error, t("removeError")));
      setConfirming(false);
    }
  }

  function handleDeleteWithUndo() {
    setConfirming(false);
    let undone = false;
    const timer = window.setTimeout(() => {
      undoTimerRef.current = null;
      if (!undone) void commitDelete();
    }, 5000);
    undoTimerRef.current = timer;
    toast(t("removedUndo"), {
      action: {
        label: t("undo"),
        onClick: () => {
          undone = true;
          window.clearTimeout(timer);
          undoTimerRef.current = null;
          toast.success(t("restored"));
        },
      },
      duration: 5500,
    });
  }

  return (
    <li className="flex flex-col gap-4 border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--line-2)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-start gap-2">
        {onSelectChange ? (
          <label className="inline-flex min-h-control min-w-control shrink-0 cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              checked={selected}
              onChange={(event) => onSelectChange(event.target.checked)}
              disabled={selectDisabled}
              aria-label={t("selectAria", { handle: item.codeforcesUsername })}
              className="size-5 accent-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
            />
          </label>
        ) : null}
        <div className="grid min-w-0 gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="break-all text-lg font-bold leading-tight">{item.codeforcesUsername}</h3>
            <span
              className={cn(
                "inline-flex border px-2 py-0.5 font-mono text-label font-semibold uppercase tracking-label",
                STATUS_BADGE[item.status],
              )}
            >
              {t(STATUS_KEYS[item.status])}
            </span>
            {item.selection ? (
              <span className="inline-flex border border-[var(--line-2)] px-2 py-0.5 font-mono text-label uppercase tracking-[0.08em] text-[var(--text-2)]">
                {item.selection && "dateRange" in item.selection
                  ? t("scopeDateRange", {
                      from: item.selection.dateRange.from,
                      to: item.selection.dateRange.to,
                    })
                  : t("scopeContests", { count: item.selection?.contestIds?.length ?? 0 })}
              </span>
            ) : null}
          </div>
          <p className="font-mono text-label uppercase tracking-[0.08em] text-[var(--muted)]">
            {t("created")}{" "}
            <time dir="ltr" dateTime={item.createdAt}>
              {formatDate(item.createdAt, undefined, locale)}
            </time>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {confirming ? (
          <>
            <Button
              ref={confirmRef}
              variant="danger"
              compact
              pending={deleteMutation.isPending}
              pendingLabel={t("removing")}
              onClick={() => {
                handleDeleteWithUndo();
              }}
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
        ) : (
          <>
            <Link
              href={`/reports/${encodeURIComponent(item.id)}`}
              aria-label={t("linkAria", { label: linkLabel, handle: item.codeforcesUsername })}
              className={buttonStyles({ compact: true, className: "shrink-0" })}
            >
              {linkLabel}
            </Link>
            {item.status === "completed" ? (
              <Link
                href={`/compare?baseId=${encodeURIComponent(item.id)}`}
                className={buttonStyles({
                  variant: "secondary",
                  compact: true,
                  className: "shrink-0",
                })}
              >
                {t("compare")}
              </Link>
            ) : null}
            {item.status !== "processing" ? (
              <Button
                variant="ghost"
                compact
                onClick={() => setConfirming(true)}
                aria-label={t("removeAria", { handle: item.codeforcesUsername })}
              >
                {t("remove")}
              </Button>
            ) : null}
          </>
        )}
      </div>
    </li>
  );
}
