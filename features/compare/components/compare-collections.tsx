"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type {
  AnalysisCompare,
  CompareCollectionStatus,
  CompareDifficultyStatistic,
  CompareLanguageStatistic,
  CompareRatingPoint,
  CompareTopicStatistic,
} from "@/lib/api/contracts";
import { formatPercent } from "@/lib/utils";
import { collectionStatusTone } from "../format";

interface Comparison<T> {
  key: string;
  base: T | null;
  target: T | null;
  status: CompareCollectionStatus;
}

function StatusBadge({ status }: { status: CompareCollectionStatus }) {
  const t = useTranslations("Compare.status");
  return (
    <span
      className={`inline-flex border px-2 py-0.5 font-mono text-label-strong font-semibold uppercase tracking-[0.08em] ${collectionStatusTone(status)}`}
    >
      {t(status)}
    </span>
  );
}

function CollectionTable<T>({
  title,
  description,
  rows,
  renderBase,
  renderTarget,
  getLabel,
}: {
  title: string;
  description: string;
  rows: Comparison<T>[];
  renderBase: (item: T | null) => string;
  renderTarget: (item: T | null) => string;
  getLabel: (row: Comparison<T>) => string;
}) {
  const t = useTranslations("Compare");
  return (
    <section className="border border-[var(--line)] bg-[var(--surface)]">
      <header className="grid gap-1 border-b border-[var(--line-2)] px-4 py-3">
        <h3 className="font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
          {title}
        </h3>
        <p className="text-xs leading-5 text-[var(--muted)]">{description}</p>
      </header>
      {rows.length === 0 ? (
        <p className="px-4 py-4 text-sm text-[var(--text-2)]">{t("noDifferences")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
                <th scope="col" className="px-4 py-2 text-start font-medium">
                  {t("itemColumn")}
                </th>
                <th scope="col" className="px-4 py-2 text-start font-medium">
                  {t("baseColumn")}
                </th>
                <th scope="col" className="px-4 py-2 text-start font-medium">
                  {t("targetColumn")}
                </th>
                <th scope="col" className="px-4 py-2 text-start font-medium">
                  {t("statusColumn")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row" className="px-4 py-2.5 text-start font-medium">
                    {getLabel(row)}
                  </th>
                  <td className="mono-number px-4 py-2.5 text-[var(--text-2)]">
                    {renderBase(row.base)}
                  </td>
                  <td className="mono-number px-4 py-2.5 font-medium">
                    {renderTarget(row.target)}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function topicValue(
  item: CompareTopicStatistic | null,
  t: (key: string, values?: Record<string, string | number>) => string,
) {
  if (!item) return "—";
  return `${formatPercent(item.solveRate)} · ${t("attemptedSolved", { attempted: item.uniqueProblemsAttempted, solved: item.uniqueProblemsSolved })}`;
}

function difficultyValue(
  item: CompareDifficultyStatistic | null,
  t: (key: string, values?: Record<string, string | number>) => string,
) {
  if (!item) return "—";
  return `${formatPercent(item.solveRate)} · ${t("attemptedSolved", { attempted: item.attemptedProblems, solved: item.solvedProblems })}`;
}

function languageValue(
  item: CompareLanguageStatistic | null,
  t: (key: string, values?: Record<string, string | number>) => string,
) {
  if (!item) return "—";
  return `${formatPercent(item.submissionAcceptanceRate)} · ${t("acceptedSubmissions", { accepted: item.acceptedSubmissionCount, submissions: item.submissionCount })}`;
}

function ratingValue(item: CompareRatingPoint | null) {
  if (!item) return "—";
  return `${item.ratingBefore} → ${item.ratingAfter} (${item.change > 0 ? "+" : ""}${item.change})`;
}

export function CompareCollections({
  collections,
}: {
  collections: AnalysisCompare["collections"];
}) {
  const t = useTranslations("Compare");
  const locale = useLocale();
  const [showUnchanged, setShowUnchanged] = useState(false);
  const translate = (key: string, values?: Record<string, string | number>) => t(key, values);

  function visible<T>(rows: Comparison<T>[]) {
    return showUnchanged ? rows : rows.filter((row) => row.status !== "unchanged");
  }

  const allRows = [
    ...collections.topicStatistics,
    ...collections.difficultyStatistics,
    ...collections.languageStatistics,
    ...collections.ratingProgression,
  ];
  const unchangedCount = allRows.filter((row) => row.status === "unchanged").length;

  return (
    <section aria-labelledby="compare-collections-heading" className="grid gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line-2)] pb-3">
        <div className="grid gap-2">
          <p className="eyebrow">{t("collectionsEyebrow")}</p>
          <h2
            id="compare-collections-heading"
            className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl"
          >
            {t("collectionsTitle")}
          </h2>
          <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)]">
            {t("collectionsDescription")}
          </p>
        </div>
        {unchangedCount > 0 ? (
          <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--text-2)]">
            <input
              type="checkbox"
              checked={showUnchanged}
              onChange={(event) => setShowUnchanged(event.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            {t("showUnchanged", { count: unchangedCount })}
          </label>
        ) : null}
      </header>

      <div className="grid gap-4">
        <CollectionTable<CompareTopicStatistic>
          title={t("collections.topicStatistics")}
          description={t("collections.topicStatisticsDescription")}
          rows={visible(collections.topicStatistics)}
          getLabel={(row) => row.key}
          renderBase={(item) => topicValue(item, translate)}
          renderTarget={(item) => topicValue(item, translate)}
        />
        <CollectionTable<CompareDifficultyStatistic>
          title={t("collections.difficultyStatistics")}
          description={t("collections.difficultyStatisticsDescription")}
          rows={visible(collections.difficultyStatistics)}
          getLabel={(row) => row.key}
          renderBase={(item) => difficultyValue(item, translate)}
          renderTarget={(item) => difficultyValue(item, translate)}
        />
        <CollectionTable<CompareLanguageStatistic>
          title={t("collections.languageStatistics")}
          description={t("collections.languageStatisticsDescription")}
          rows={visible(collections.languageStatistics)}
          getLabel={(row) => row.key}
          renderBase={(item) => languageValue(item, translate)}
          renderTarget={(item) => languageValue(item, translate)}
        />
        <CollectionTable<CompareRatingPoint>
          title={t("collections.ratingProgression")}
          description={t("collections.ratingProgressionDescription")}
          rows={visible(collections.ratingProgression)}
          getLabel={(row) => {
            const point = row.target ?? row.base;
            if (!point) return row.key;
            return `${point.contestName} (${new Date(point.date).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", { timeZone: "UTC" })})`;
          }}
          renderBase={ratingValue}
          renderTarget={ratingValue}
        />
      </div>
    </section>
  );
}
