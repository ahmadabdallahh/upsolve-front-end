"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Analysis, AnalysisReport } from "@/lib/api/contracts";
import { ReportHeader } from "./report-header";
import { ReportMetrics } from "./report-metrics";
import { ReportRecommendations } from "./report-recommendations";
import { ReportSignals } from "./report-signals";
import { ReportTopicStrengthMap } from "./report-topic-strength-map";
import { ReportRecommendedProblems } from "./report-recommended-problems";
import { ReportTables } from "./report-tables";
import { ReportInterpretations } from "./report-interpretations";
import { ReportProvenance } from "./report-provenance";
import { ReportSection } from "./report-ui";
import dynamic from "next/dynamic";
import { useState } from "react";
import { recordFeedback } from "@/lib/analytics";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartBoundary } from "./chart-boundary";

const RatingProgressionChart = dynamic(
  () => import("./rating-chart").then((mod) => mod.RatingProgressionChart),
  {
    loading: () => <Skeleton className="h-[320px] w-full" />,
  },
);
const RateBarChart = dynamic(() => import("./rate-bar-chart").then((mod) => mod.RateBarChart), {
  loading: () => <Skeleton className="h-[280px] w-full" />,
});
import {
  formatSigned,
  mapDifficultyBars,
  mapRatingProgression,
  mapTopicBars,
  type RateBarDatum,
  type RatingChartDatum,
} from "../helpers";

const TOC = [
  { id: "metrics", key: "metrics" },
  { id: "recommendations", key: "recommendations" },
  { id: "signals", key: "signals" },
  { id: "topic-strength", key: "topicStrength" },
  { id: "recommended-problems", key: "recommendedProblems" },
  { id: "rating-progression", key: "rating" },
  { id: "topic-rates", key: "topics" },
  { id: "difficulty-rates", key: "difficulty" },
  { id: "statistics", key: "statistics" },
  { id: "interpretations", key: "interpretations" },
  { id: "provenance", key: "provenance" },
] as const;

function ratingSummary(
  rows: RatingChartDatum[],
  t: ReturnType<typeof useTranslations<"Report.summary">>,
) {
  if (rows.length === 0) return t("ratingEmpty");
  const first = rows[0];
  const last = rows[rows.length - 1];
  const peak = Math.max(...rows.map((row) => row.ratingAfter));
  const net = formatSigned(last.ratingAfter - first.ratingBefore);
  if (rows.length === 1) {
    return t("ratingOne", { first: first.dateLabel, peak, latest: last.ratingAfter, net });
  }
  return t("rating", {
    count: rows.length,
    first: first.dateLabel,
    last: last.dateLabel,
    peak,
    latest: last.ratingAfter,
    net,
  });
}

function rateSummary(
  rows: RateBarDatum[],
  scopeKey: "topic" | "difficulty",
  t: ReturnType<typeof useTranslations<"Report.summary">>,
) {
  const one = rows.length === 1;
  const scopePlural = t(`${scopeKey}ScopePlural`);
  const scopeSingle = t(`${scopeKey}Scope`);
  if (rows.length === 0) return t("rateEmpty", { scope: scopeSingle });
  const rated = rows.filter((row) => row.rawRate !== null);
  if (rated.length === 0) {
    return t("rateUnavailable", { count: rows.length, scope: scopePlural });
  }
  const highest = rated[0];
  const lowest = rated[rated.length - 1];
  if (rated.length === 1) {
    return t("rateOne", {
      count: rows.length,
      scope: one ? scopeSingle : scopePlural,
      label: highest.label,
      rate: highest.rateLabel,
    });
  }
  return t("rate", {
    count: rows.length,
    scope: one ? scopeSingle : scopePlural,
    highLabel: highest.label,
    highRate: highest.rateLabel,
    lowLabel: lowest.label,
    lowRate: lowest.rateLabel,
  });
}

export function ReportContent({
  analysis,
  report,
  actions,
  headingLevel = "h1",
}: {
  analysis: Analysis;
  report: AnalysisReport;
  actions?: React.ReactNode;
  headingLevel?: "h1" | "h2";
}) {
  const t = useTranslations("Report.sections");
  const tSummary = useTranslations("Report.summary");
  const tToc = useTranslations("Report.toc");
  const tVerdict = useTranslations("Report.verdict");
  const [feedback, setFeedback] = useState<string | null>(null);
  const locale = useLocale();
  const ratingData = mapRatingProgression(report.ratingProgression, locale);
  const topicBars = mapTopicBars(report.topicStatistics);
  const difficultyBars = mapDifficultyBars(report.difficultyStatistics);
  const topRecommendation = report.interpretations.recommendations.items[0];
  const topGrowth = report.weaknesses[0]?.tag;

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-10 sm:px-8">
      <ReportHeader analysis={analysis} report={report} headingLevel={headingLevel} />
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}

      <section
        aria-labelledby="verdict-heading"
        className="grid gap-2 border border-[var(--accent)] bg-[var(--surface)] p-5"
      >
        <p className="eyebrow">{tVerdict("eyebrow")}</p>
        <h2 id="verdict-heading" className="text-xl font-extrabold uppercase tracking-[-0.02em]">
          {tVerdict("title")}
        </h2>
        {topRecommendation ? (
          <p className="text-sm leading-6 text-[var(--text)]">
            <strong>{topRecommendation.title}:</strong> {topRecommendation.action}
          </p>
        ) : (
          <p className="text-sm leading-6 text-[var(--text-2)]">{tVerdict("noRecommendation")}</p>
        )}
        <p className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
          {topGrowth ? tVerdict("growthArea", { tag: topGrowth }) : tVerdict("noGrowthArea")}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
            {tVerdict("usefulQuestion")}
          </span>
          {feedback ? (
            <span role="status" className="text-xs text-[var(--ok)]">
              {tVerdict("feedbackThanks")}
            </span>
          ) : (
            <>
              <button
                type="button"
                className="min-h-control border border-[var(--line-2)] px-3 font-mono text-label uppercase"
                onClick={() => {
                  recordFeedback("report_useful", "yes", analysis.id);
                  setFeedback("yes");
                }}
              >
                {tVerdict("usefulYes")}
              </button>
              <button
                type="button"
                className="min-h-control border border-[var(--line-2)] px-3 font-mono text-label uppercase"
                onClick={() => {
                  recordFeedback("report_useful", "no", analysis.id);
                  setFeedback("no");
                }}
              >
                {tVerdict("usefulNo")}
              </button>
            </>
          )}
        </div>
      </section>

      <nav
        aria-label={tToc("label")}
        className="sticky top-16 z-20 -mx-5 overflow-x-auto border-y border-[var(--line-2)] bg-[var(--bg)] px-5 py-2 sm:-mx-8 sm:px-8"
      >
        <ul className="flex gap-1 whitespace-nowrap" role="list">
          {TOC.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="inline-flex min-h-control items-center border border-transparent px-2 font-mono text-label uppercase tracking-[0.08em] text-[var(--text-2)] hover:border-[var(--line-2)] hover:text-[var(--accent)]"
              >
                {tToc(item.key)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <ReportMetrics report={report} />
      <ReportRecommendations items={report.interpretations.recommendations.items} />
      <ReportSignals strengths={report.strengths} weaknesses={report.weaknesses} />
      <ReportTopicStrengthMap items={report.topicStrengthMap} />
      <ReportRecommendedProblems items={report.recommendedProblems} />

      <ReportSection
        id="rating-progression"
        index="06"
        eyebrow={t("ratingEyebrow")}
        title={t("ratingTitle")}
        description={t("ratingDescription")}
      >
        <ChartBoundary>
          <RatingProgressionChart data={ratingData} summary={ratingSummary(ratingData, tSummary)} />
        </ChartBoundary>
      </ReportSection>

      <ReportSection
        id="topic-rates"
        index="07"
        eyebrow={t("topicEyebrow")}
        title={t("topicTitle")}
        description={t("topicDescription")}
      >
        <ChartBoundary>
          <RateBarChart
            data={topicBars}
            summary={rateSummary(topicBars, "topic", tSummary)}
            tableCaption={t("topicCaption", { count: topicBars.length })}
            emptyTitle={t("topicEmptyTitle")}
            emptyDescription={t("topicEmptyDescription")}
          />
        </ChartBoundary>
      </ReportSection>

      <ReportSection
        id="difficulty-rates"
        index="08"
        eyebrow={t("difficultyEyebrow")}
        title={t("difficultyTitle")}
        description={t("difficultyDescription")}
      >
        <ChartBoundary>
          <RateBarChart
            data={difficultyBars}
            summary={rateSummary(difficultyBars, "difficulty", tSummary)}
            tableCaption={t("difficultyCaption", { count: difficultyBars.length })}
            emptyTitle={t("difficultyEmptyTitle")}
            emptyDescription={t("difficultyEmptyDescription")}
          />
        </ChartBoundary>
      </ReportSection>

      <ReportTables report={report} />
      <ReportInterpretations interpretations={report.interpretations} />
      <ReportProvenance analysis={analysis} report={report} />
    </main>
  );
}
