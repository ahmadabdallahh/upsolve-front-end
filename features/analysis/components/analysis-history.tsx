"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { getRuntimePreferences, PREFERENCES_CHANGE_EVENT } from "@/lib/preferences";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { useAnalysisHistory, useBulkDeleteAnalysesMutation } from "../hooks";
import { AnalysisHistoryItem } from "./history-item";
import {
  EMPTY_FILTERS,
  HistoryFilterForm,
  readFiltersFromUrl,
  writeFiltersToUrl,
  type HistoryFilterState,
} from "./history-filters";

export function AnalysisHistory() {
  const t = useTranslations("Analysis.history");
  const tFilters = useTranslations("AnalysisExtra.filters");
  const tCommon = useTranslations("Common");
  const [filters, setFilters] = useState<HistoryFilterState>(() => {
    const preferred = getRuntimePreferences()?.defaultAnalysisStatus;
    return readFiltersFromUrl(preferred && preferred !== "all" ? preferred : undefined);
  });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmingBulk, setConfirmingBulk] = useState(false);
  const [bulkError, setBulkError] = useState<unknown>(null);

  useEffect(() => {
    const syncFromUrl = () => {
      const preferred = getRuntimePreferences()?.defaultAnalysisStatus;
      setSelectedIds(new Set());
      setConfirmingBulk(false);
      setFilters(readFiltersFromUrl(preferred && preferred !== "all" ? preferred : undefined));
    };
    const syncDefaultStatus = () => {
      if (new URLSearchParams(window.location.search).has("status")) return;
      const preferred = getRuntimePreferences()?.defaultAnalysisStatus;
      if (!preferred || preferred === "all") return;
      setFilters((current) => (current.status ? current : { ...current, status: preferred }));
    };
    window.addEventListener("popstate", syncFromUrl);
    window.addEventListener(PREFERENCES_CHANGE_EVENT, syncDefaultStatus);
    return () => {
      window.removeEventListener("popstate", syncFromUrl);
      window.removeEventListener(PREFERENCES_CHANGE_EVENT, syncDefaultStatus);
    };
  }, []);

  const {
    data,
    error,
    isLoading,
    isError,
    isFetching,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useAnalysisHistory({
    status: filters.status || undefined,
    handle: filters.handle || undefined,
  });

  const items = Array.from(
    new Map(
      (data?.pages.flatMap((page) => page.analyses) ?? []).map((item) => [item.id, item]),
    ).values(),
  );
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);
  const hasActiveFilters = Boolean(filters.status || filters.handle);
  const bulkDelete = useBulkDeleteAnalysesMutation();
  useSessionExpiredRedirect(bulkError);

  const selectableItems = items.filter((item) => item.status !== "processing");
  const allSelected =
    selectableItems.length > 0 && selectableItems.every((item) => selectedIds.has(item.id));
  const selectedCount = selectedIds.size;

  function applyFilters(next: HistoryFilterState) {
    setSelectedIds(new Set());
    setConfirmingBulk(false);
    setFilters(next);
    writeFiltersToUrl(next);
  }

  function toggleSelected(analysisId: string, checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(analysisId);
      else next.delete(analysisId);
      return next;
    });
    setConfirmingBulk(false);
  }

  function toggleAll() {
    setSelectedIds(allSelected ? new Set() : new Set(selectableItems.map((item) => item.id)));
    setConfirmingBulk(false);
  }

  async function handleBulkDelete() {
    if (selectedCount === 0 || bulkDelete.isPending) return;
    try {
      const result = await bulkDelete.mutateAsync([...selectedIds]);
      toast.success(
        t(result.deletedIds.length === 1 ? "bulkRemovedOne" : "bulkRemoved", {
          count: result.deletedIds.length,
        }),
      );
      setSelectedIds(new Set());
      setConfirmingBulk(false);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setBulkError(cause);
      toast.error(errorMessage(cause, t("bulkDeleteError")));
      setConfirmingBulk(false);
    }
  }

  return (
    <section aria-labelledby="history-heading" className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line-2)] pb-4">
        <div className="grid gap-2">
          <p className="eyebrow">{t("eyebrow")}</p>
          <h2
            id="history-heading"
            tabIndex={-1}
            className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl"
          >
            {t("title")}
          </h2>
        </div>
        <p className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
          {t("newestFirst")}
        </p>
      </div>

      <HistoryFilterForm
        key={`${filters.status}|${filters.handle}`}
        initialFilters={filters}
        onApply={applyFilters}
        pending={isFetching && !isFetchingNextPage}
      />

      {isLoading || (isError && sessionExpired) ? (
        <div className="grid gap-3" role="status" aria-label={t("loading")}>
          <span className="sr-only">{t("loading")}</span>
          <Skeleton className="h-[86px]" />
          <Skeleton className="h-[86px]" />
          <Skeleton className="h-[86px]" />
        </div>
      ) : isError && items.length === 0 ? (
        <ErrorState
          headingLevel={3}
          title={t("loadError")}
          description={errorMessage(error, tCommon("somethingWentWrong"))}
          onRetry={() => void refetch()}
          pending={isFetching}
          retryLabel={t("retry")}
        />
      ) : items.length === 0 ? (
        <EmptyState
          headingLevel={3}
          title={hasActiveFilters ? tFilters("emptyFilteredTitle") : t("emptyTitle")}
          description={
            hasActiveFilters ? tFilters("emptyFilteredDescription") : t("emptyDescription")
          }
          action={
            hasActiveFilters ? (
              <Button
                compact
                variant="secondary"
                onClick={() => applyFilters(EMPTY_FILTERS)}
                disabled={isFetching}
              >
                {tFilters("clearFilters")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border border-[var(--line)] bg-[var(--surface)] px-3 py-2">
            <label className="inline-flex min-h-control cursor-pointer items-center gap-2 font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--text-2)]">
              <SelectAllCheckbox
                checked={allSelected}
                indeterminate={selectedCount > 0 && !allSelected}
                disabled={selectableItems.length === 0 || bulkDelete.isPending}
                onChange={toggleAll}
                label={t("selectAll")}
              />
              {t("selectAll")}
            </label>
            {selectedCount > 0 ? (
              <span
                className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--accent)]"
                role="status"
              >
                {t("selectedCount", { count: selectedCount })}
              </span>
            ) : null}
            <div className="ms-auto flex flex-wrap items-center gap-2">
              {selectedCount === 0 ? null : confirmingBulk ? (
                <>
                  <Button
                    compact
                    variant="danger"
                    pending={bulkDelete.isPending}
                    pendingLabel={t("bulkDeleting")}
                    onClick={() => void handleBulkDelete()}
                  >
                    {t("bulkConfirm", { count: selectedCount })}
                  </Button>
                  <Button
                    compact
                    variant="secondary"
                    disabled={bulkDelete.isPending}
                    onClick={() => setConfirmingBulk(false)}
                  >
                    {t("bulkCancel")}
                  </Button>
                </>
              ) : (
                <Button
                  compact
                  variant="danger"
                  disabled={selectedCount === 0 || bulkDelete.isPending}
                  onClick={() => setConfirmingBulk(true)}
                >
                  {t("bulkDelete", { count: selectedCount })}
                </Button>
              )}
            </div>
          </div>

          <ul className="grid gap-3">
            {items.map((item) => (
              <AnalysisHistoryItem
                key={item.id}
                item={item}
                selected={selectedIds.has(item.id)}
                onSelectChange={(checked) => toggleSelected(item.id, checked)}
                selectDisabled={item.status === "processing" || bulkDelete.isPending}
              />
            ))}
          </ul>

          <div className="grid justify-items-start gap-3">
            {isFetchNextPageError ? (
              <p role="alert" className="text-sm text-[var(--danger)]">
                {t("loadMoreError")}
              </p>
            ) : null}
            {hasNextPage ? (
              <Button
                variant="secondary"
                onClick={() => void fetchNextPage()}
                pending={isFetchingNextPage}
                pendingLabel={t("loadingMore")}
              >
                {t("loadMore")}
              </Button>
            ) : (
              <p className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
                {t("noMore")}
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function SelectAllCheckbox({
  checked,
  indeterminate,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  onChange: () => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      disabled={disabled}
      aria-label={label}
      className="size-5 accent-[var(--accent)] disabled:opacity-50"
    />
  );
}
