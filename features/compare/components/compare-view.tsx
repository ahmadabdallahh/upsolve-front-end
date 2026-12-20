"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ArrowsLeftRight } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { ApiError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { AnalysisHistoryItem, CompareSummary } from "@/lib/api/contracts";
import { errorMessage } from "@/lib/utils";
import { useSessionExpiredRedirect, useSessionQuery } from "@/features/auth/hooks";
import { getAnalysis } from "@/features/analysis/api";
import { useCompareAnalysesQuery, useCompletedAnalysesQuery } from "../hooks";
import { selectionLabel, summaryDate } from "../format";
import { CompareCollections } from "./compare-collections";
import { CompareScalars } from "./compare-scalars";

const ERROR_KEYS: Record<string, string> = {
  COMPARE_HANDLE_MISMATCH: "handleMismatch",
  COMPARE_INCOMPATIBLE: "incompatible",
  ANALYSIS_NOT_COMPLETED: "notCompleted",
  NOT_FOUND: "notFound",
  VALIDATION_ERROR: "validation",
};

function compareErrorMessage(error: unknown, t: (key: string) => string) {
  if (error instanceof ApiError) {
    const key = ERROR_KEYS[error.code];
    if (key) return t(`errors.${key}`);
  }
  return errorMessage(error, t("errors.generic"));
}

function AnalysisSummaryCard({
  label,
  summary,
  href,
}: {
  label: string;
  summary: CompareSummary;
  href: string;
}) {
  const t = useTranslations("Compare");
  const locale = useLocale();
  return (
    <article className="border border-[var(--line)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-label uppercase tracking-label text-[var(--accent)]">
          {label}
        </p>
        <Link
          href={href}
          className="font-mono text-label uppercase tracking-[0.08em] text-[var(--text-2)] underline-offset-4 hover:text-[var(--accent)] hover:underline"
        >
          {t("openReport")}
        </Link>
      </div>
      <h3 className="mt-2 break-all text-xl font-extrabold uppercase leading-tight">
        {summary.codeforcesUsername}
      </h3>
      <dl className="mt-3 grid gap-1.5 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--muted)]">{t("createdAt")}</dt>
          <dd className="mono-number text-end text-[var(--text-2)]">
            {summaryDate(summary, locale)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--muted)]">{t("scopeColumn")}</dt>
          <dd className="text-end text-[var(--text-2)]">
            {selectionLabel(summary.selection, (key, values) => t(key, values))}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[var(--muted)]">{t("versions")}</dt>
          <dd className="mono-number text-end text-[var(--text-2)]">
            {summary.schemaVersion} / {summary.metricVersion}
          </dd>
        </div>
      </dl>
    </article>
  );
}

function optionLabel(
  item: {
    codeforcesUsername: string;
    createdAt: string;
    selection?: Parameters<typeof selectionLabel>[0];
  },
  t: (key: string, values?: Record<string, string | number>) => string,
  locale: string,
) {
  const date = new Date(item.createdAt).toLocaleString(locale === "ar" ? "ar-EG" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return `${date} — ${selectionLabel(item.selection, t)}`;
}

function alternateAnalysisId(options: AnalysisHistoryItem[], id: string) {
  const selected = options.find((item) => item.id === id);
  if (!selected) return "";
  const byDateDesc = [...options].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const sameHandle = byDateDesc.find(
    (item) => item.id !== id && item.codeforcesUsername === selected.codeforcesUsername,
  );
  return sameHandle?.id ?? "";
}

export function CompareView({
  initialBaseId = "",
  initialTargetId = "",
}: {
  initialBaseId?: string;
  initialTargetId?: string;
}) {
  const t = useTranslations("Compare");
  const locale = useLocale();
  const { data: user } = useSessionQuery();
  const optionsQuery = useCompletedAnalysesQuery();
  const [selectedBaseId, setBaseId] = useState(initialBaseId);
  const [selectedTargetId, setTargetId] = useState(initialTargetId);
  const loadedOptions = useMemo<AnalysisHistoryItem[]>(
    () => (optionsQuery.data?.analyses ?? []) as AnalysisHistoryItem[],
    [optionsQuery.data],
  );
  const requestedIds = [initialBaseId, initialTargetId].filter(
    (id) => id && !loadedOptions.some((item) => item.id === id),
  );
  const missingQueries = useQueries({
    queries: requestedIds.map((id) => ({
      queryKey: [...queryKeys.analysis(id), "compare-option"] as const,
      queryFn: ({ signal }: { signal: AbortSignal }) => getAnalysis(id, signal),
      retry: false,
    })),
  });
  const missingLoading = missingQueries.some((query) => query.isPending);
  const missingError = missingQueries.some((query) => query.isError);
  const fetchedOptions = missingQueries
    .map((query) => query.data)
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const options = useMemo(() => {
    const merged = [...loadedOptions];
    for (const item of fetchedOptions) {
      if (!merged.some((entry) => entry.id === item.id)) {
        merged.push({
          id: item.id,
          codeforcesUsername: item.codeforcesUsername,
          status: item.status,
          selection: item.selection ?? null,
          startedAt: item.startedAt,
          completedAt: item.completedAt,
          createdAt: item.createdAt,
        });
      }
    }
    return merged;
  }, [fetchedOptions, loadedOptions]);

  const grouped = useMemo(() => {
    const map = new Map<string, AnalysisHistoryItem[]>();
    for (const item of options) {
      const list = map.get(item.codeforcesUsername) ?? [];
      list.push(item);
      map.set(item.codeforcesUsername, list);
    }
    return [...map.entries()];
  }, [options]);

  const defaultPair = useMemo(() => {
    const byDateDesc = [...options].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
    const saved = user?.codeforcesHandle?.toLowerCase();
    const chosenHandle =
      (saved &&
      byDateDesc.some(
        (item) =>
          item.codeforcesUsername.toLowerCase() === saved &&
          byDateDesc.filter((x) => x.codeforcesUsername.toLowerCase() === saved).length >= 2,
      )
        ? saved
        : undefined) ??
      byDateDesc.find(
        (item) =>
          byDateDesc.filter((other) => other.codeforcesUsername === item.codeforcesUsername)
            .length >= 2,
      )?.codeforcesUsername;
    if (!chosenHandle) return { baseId: "", targetId: "" };
    const sameHandle = byDateDesc.filter((item) => item.codeforcesUsername === chosenHandle);
    return { baseId: sameHandle[1]?.id ?? "", targetId: sameHandle[0]?.id ?? "" };
  }, [options, user?.codeforcesHandle]);

  let baseId = selectedBaseId || defaultPair.baseId;
  let targetId = selectedTargetId || defaultPair.targetId;
  if (selectedBaseId && !selectedTargetId) {
    targetId = alternateAnalysisId(options, selectedBaseId) || defaultPair.targetId;
  } else if (!selectedBaseId && selectedTargetId) {
    baseId = alternateAnalysisId(options, selectedTargetId) || defaultPair.baseId;
  } else if (!selectedBaseId && !selectedTargetId && baseId === targetId) {
    targetId = alternateAnalysisId(options, baseId);
  }
  const unresolvedProvided =
    Boolean(initialBaseId && !options.some((item) => item.id === initialBaseId)) ||
    Boolean(initialTargetId && !options.some((item) => item.id === initialTargetId));
  const optionsSessionExpired = useSessionExpiredRedirect(optionsQuery.error);

  useEffect(() => {
    if (!baseId || !targetId || unresolvedProvided) return;
    const params = new URLSearchParams({ baseId, targetId });
    window.history.replaceState(null, "", `/compare?${params.toString()}`);
  }, [baseId, targetId, unresolvedProvided]);

  const sameSelection = Boolean(baseId && targetId && baseId === targetId);
  const compareQuery = useCompareAnalysesQuery(baseId, targetId);
  const compareSessionExpired = useSessionExpiredRedirect(compareQuery.error);
  const translate = (key: string, values?: Record<string, string | number>) => t(key, values);

  if (optionsQuery.isPending || (missingLoading && requestedIds.length > 0)) {
    return (
      <main
        id="main-content"
        className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14"
      >
        <PageSkeleton label={t("loadingOptions")} embedded />
      </main>
    );
  }

  if (missingError && unresolvedProvided) {
    return (
      <main
        id="main-content"
        className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14"
      >
        <ErrorState
          title={t("errors.notFound")}
          description={t("unresolvedDeepLink")}
          onRetry={() => window.location.reload()}
        />
      </main>
    );
  }

  if (optionsQuery.isError && !optionsSessionExpired) {
    return (
      <main
        id="main-content"
        className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14"
      >
        <ErrorState
          title={t("optionsErrorTitle")}
          description={errorMessage(optionsQuery.error, t("errors.generic"))}
          onRetry={() => void optionsQuery.refetch()}
          pending={optionsQuery.isFetching}
        />
      </main>
    );
  }

  if ((options.length < 2 || !defaultPair.targetId) && !initialBaseId && !initialTargetId) {
    return (
      <main
        id="main-content"
        className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 sm:px-8 sm:py-14"
      >
        <header className="grid gap-3">
          <p className="eyebrow flex items-center gap-2.5">
            <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
            {t("eyebrow")}
          </p>
          <h1 className="display-title max-w-4xl">
            {t("titleBefore")}
            <span className="text-[var(--accent)]">{t("titleAccent")}</span>
            {t("titleAfter")}
          </h1>
        </header>
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Link
              href="/dashboard"
              className="inline-flex min-h-control items-center border border-[var(--line-2)] bg-[var(--bg)] px-4 font-mono text-label font-semibold uppercase tracking-label transition hover:bg-[var(--text)] hover:text-[var(--bg)]"
            >
              {t("goToDashboard")}
            </Link>
          }
        />
      </main>
    );
  }

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full min-w-0 max-w-7xl gap-10 px-5 py-10 sm:px-8 sm:py-14"
    >
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          {t("eyebrow")}
        </p>
        <h1 className="display-title max-w-4xl">
          {t("titleBefore")}
          <span className="text-[var(--accent)]">{t("titleAccent")}</span>
          {t("titleAfter")}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)] sm:text-base">
          {t("description")}
        </p>
      </header>

      <section
        aria-labelledby="compare-select-heading"
        className="panel-elevated grid min-w-0 gap-5 p-5 sm:p-7"
      >
        <div className="grid gap-1">
          <p className="eyebrow">{t("selectEyebrow")}</p>
          <h2
            id="compare-select-heading"
            className="text-xl font-extrabold uppercase tracking-[-0.02em]"
          >
            {t("selectTitle")}
          </h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-end">
          <div className="grid gap-2">
            <label
              htmlFor="compare-base"
              className="font-mono text-label-strong font-semibold uppercase tracking-label text-[var(--text-2)]"
            >
              {t("baseLabel")}
            </label>
            <select
              id="compare-base"
              value={baseId}
              onChange={(event) => setBaseId(event.target.value)}
              className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
            >
              {grouped.map(([handle, items]) => (
                <optgroup key={handle} label={handle}>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {optionLabel(item, translate, locale)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <Button
            type="button"
            variant="secondary"
            compact
            className="justify-self-start lg:mb-0.5"
            onClick={() => {
              setBaseId(targetId);
              setTargetId(baseId);
            }}
            aria-label={t("swap")}
          >
            <ArrowsLeftRight size={16} weight="light" aria-hidden /> {t("swapShort")}
          </Button>
          <div className="grid gap-2">
            <label
              htmlFor="compare-target"
              className="font-mono text-label-strong font-semibold uppercase tracking-label text-[var(--text-2)]"
            >
              {t("targetLabel")}
            </label>
            <select
              id="compare-target"
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
              className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
            >
              {grouped.map(([handle, items]) => (
                <optgroup key={handle} label={handle}>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {optionLabel(item, translate, locale)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs leading-5 text-[var(--muted)]">{t("optionsHint")}</p>
          {"hasNextPage" in optionsQuery && optionsQuery.hasNextPage ? (
            <Button
              compact
              variant="secondary"
              pending={
                "isFetchingNextPage" in optionsQuery && Boolean(optionsQuery.isFetchingNextPage)
              }
              onClick={() => {
                if (
                  "fetchNextPage" in optionsQuery &&
                  typeof optionsQuery.fetchNextPage === "function"
                ) {
                  void optionsQuery.fetchNextPage();
                }
              }}
            >
              {t("loadMoreAnalyses")}
            </Button>
          ) : null}
        </div>
      </section>

      {sameSelection ? (
        <p
          role="alert"
          className="border border-[var(--danger)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {t("sameSelection")}
        </p>
      ) : compareQuery.isPending ? (
        <PageSkeleton label={t("loadingCompare")} embedded />
      ) : compareQuery.isError ? (
        compareSessionExpired ? (
          <PageSkeleton label={t("loadingCompare")} embedded />
        ) : (
          <ErrorState
            title={t("compareErrorTitle")}
            description={compareErrorMessage(compareQuery.error, (key) => t(key))}
            onRetry={() => void compareQuery.refetch()}
            pending={compareQuery.isFetching}
          />
        )
      ) : compareQuery.data ? (
        <>
          <section aria-labelledby="compare-summary-heading" className="grid gap-4">
            <header className="grid gap-2">
              <p className="eyebrow">{t("summaryEyebrow")}</p>
              <h2
                id="compare-summary-heading"
                className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl"
              >
                {t("summaryTitle")}
              </h2>
            </header>
            <div className="grid gap-4 md:grid-cols-2">
              <AnalysisSummaryCard
                label={t("baseLabel")}
                summary={compareQuery.data.base}
                href={`/reports/${encodeURIComponent(compareQuery.data.base.analysisId)}`}
              />
              <AnalysisSummaryCard
                label={t("targetLabel")}
                summary={compareQuery.data.target}
                href={`/reports/${encodeURIComponent(compareQuery.data.target.analysisId)}`}
              />
            </div>
          </section>
          <CompareScalars scalar={compareQuery.data.scalar} />
          <CompareCollections collections={compareQuery.data.collections} />
        </>
      ) : null}
    </main>
  );
}
