"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { AnalysisStatus } from "@/lib/api/contracts";
import { codeforcesHandleSchema } from "../schemas";

const STATUSES: AnalysisStatus[] = ["pending", "processing", "completed", "failed", "cancelled"];

export type HistoryFilterState = { status: AnalysisStatus | ""; handle: string };

export const EMPTY_FILTERS: HistoryFilterState = { status: "", handle: "" };

export function readFiltersFromUrl(defaultStatus?: AnalysisStatus | ""): HistoryFilterState {
  if (typeof window === "undefined") return EMPTY_FILTERS;
  const params = new URLSearchParams(window.location.search);
  const rawStatus = params.get("status");
  const status = STATUSES.includes(rawStatus as AnalysisStatus)
    ? (rawStatus as AnalysisStatus)
    : params.has("status")
      ? ""
      : defaultStatus && STATUSES.includes(defaultStatus)
        ? defaultStatus
        : "";
  const rawHandle = params.get("handle") ?? "";
  const parsedHandle = codeforcesHandleSchema.safeParse(rawHandle);
  return { status, handle: rawHandle && parsedHandle.success ? parsedHandle.data : "" };
}

export function writeFiltersToUrl(filters: HistoryFilterState) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  if (filters.status) params.set("status", filters.status);
  else params.delete("status");
  const handle = filters.handle.trim();
  if (handle) params.set("handle", handle);
  else params.delete("handle");
  const query = params.toString();
  window.history.pushState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
  );
}

export function HistoryFilterForm({
  initialFilters,
  onApply,
  pending,
}: {
  initialFilters: HistoryFilterState;
  onApply: (filters: HistoryFilterState) => void;
  pending: boolean;
}) {
  const tFilters = useTranslations("AnalysisExtra.filters");
  const [draft, setDraft] = useState<HistoryFilterState>(initialFilters);
  const [handleError, setHandleError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const handle = draft.handle.trim();
    if (handle && !codeforcesHandleSchema.safeParse(handle).success) {
      setHandleError(tFilters("error"));
      return;
    }
    setHandleError(null);
    onApply({ status: draft.status, handle });
  }

  function reset() {
    setHandleError(null);
    setDraft(EMPTY_FILTERS);
    onApply(EMPTY_FILTERS);
  }

  const statusOptions: { value: AnalysisStatus | ""; label: string }[] = [
    { value: "", label: tFilters("allStatuses") },
    { value: "pending", label: tFilters("statusPending") },
    { value: "processing", label: tFilters("statusProcessing") },
    { value: "completed", label: tFilters("statusCompleted") },
    { value: "failed", label: tFilters("statusFailed") },
    { value: "cancelled", label: tFilters("statusCancelled") },
  ];

  return (
    <form
      onSubmit={submit}
      aria-label={tFilters("title")}
      className="grid items-end gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-[1fr_1fr_auto]"
    >
      <div className="grid gap-2">
        <label
          htmlFor="history-status"
          className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]"
        >
          {tFilters("statusLabel")}
        </label>
        <select
          id="history-status"
          value={draft.status}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              status: event.target.value as AnalysisStatus | "",
            }))
          }
          className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs uppercase tracking-[0.06em] text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
        >
          {statusOptions.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-2">
        <label
          htmlFor="history-handle"
          className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]"
        >
          {tFilters("handleLabel")}
        </label>
        <input
          id="history-handle"
          value={draft.handle}
          onChange={(event) => {
            setHandleError(null);
            setDraft((current) => ({ ...current, handle: event.target.value }));
          }}
          placeholder={tFilters("handlePlaceholder")}
          dir="ltr"
          autoComplete="off"
          aria-invalid={handleError ? true : undefined}
          aria-describedby={handleError ? "history-handle-error" : undefined}
          className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
        />
        {handleError ? (
          <p
            id="history-handle-error"
            role="alert"
            className="text-xs leading-5 text-[var(--danger)]"
          >
            {handleError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" compact pending={pending} pendingLabel={tFilters("applying")}>
          {tFilters("apply")}
        </Button>
        <Button type="button" compact variant="secondary" onClick={reset}>
          {tFilters("reset")}
        </Button>
      </div>
    </form>
  );
}
