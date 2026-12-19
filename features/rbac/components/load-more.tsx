"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function LoadMore({
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  fetchNextPage,
  ariaLabel,
}: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  fetchNextPage: () => unknown;
  ariaLabel?: string;
}) {
  const t = useTranslations("Rbac");
  return (
    <div className="grid justify-items-start gap-3">
      {isFetchNextPageError ? (
        <p role="alert" className="text-sm text-[var(--danger)]">
          {t("loadMoreError")}
        </p>
      ) : null}
      {hasNextPage ? (
        <Button
          aria-label={ariaLabel}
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
  );
}
