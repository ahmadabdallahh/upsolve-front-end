"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { errorMessage } from "@/lib/utils";
import { useAnalysisHistory } from "../hooks";
import { AnalysisHistoryItem } from "./history-item";

export function AnalysisHistory() {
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
  } = useAnalysisHistory();

  const items = Array.from(
    new Map(
      (data?.pages.flatMap((page) => page.analyses) ?? []).map((item) => [item.id, item]),
    ).values(),
  );

  return (
    <section aria-labelledby="history-heading" className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line-2)] pb-4">
        <div className="grid gap-2">
          <p className="eyebrow">Archive</p>
          <h2 id="history-heading" className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl">
            Analysis history
          </h2>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">
          Newest first
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-3" role="status" aria-label="Loading analysis history">
          <span className="sr-only">Loading analysis history</span>
          <Skeleton className="h-[86px]" />
          <Skeleton className="h-[86px]" />
          <Skeleton className="h-[86px]" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load analysis history"
          description={errorMessage(error)}
          onRetry={() => void refetch()}
          pending={isFetching}
          retryLabel="Retry"
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No analyses yet"
          description="Enter a Codeforces handle above to start your first streamed analysis."
        />
      ) : (
        <>
          <ul className="grid gap-3">
            {items.map((item) => (
              <AnalysisHistoryItem key={item.id} item={item} />
            ))}
          </ul>

          <div className="grid justify-items-start gap-3">
            {isFetchNextPageError ? (
              <p role="alert" className="text-sm text-[var(--danger)]">
                Could not load more analyses.
              </p>
            ) : null}
            {hasNextPage ? (
              <Button
                variant="secondary"
                onClick={() => void fetchNextPage()}
                pending={isFetchingNextPage}
                pendingLabel="Loading more"
              >
                Load more
              </Button>
            ) : (
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">
                No more analyses.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
