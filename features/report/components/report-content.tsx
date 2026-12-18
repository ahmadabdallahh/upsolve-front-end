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
import { RatingProgressionChart } from "./rating-chart";
import { RateBarChart } from "./rate-bar-chart";
import {
  formatSigned,
  mapDifficultyBars,
  mapRatingProgression,
  mapTopicBars,
  type RateBarDatum,
  type RatingChartDatum,
} from "../helpers";

function ratingSummary(rows: RatingChartDatum[], t: ReturnType<typeof useTranslations<"Report.summary">>) {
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
    return t("rateOne", { count: rows.length, scope: one ? scopeSingle : scopePlural, label: highest.label, rate: highest.rateLabel });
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
}: {
  analysis: Analysis;
  report: AnalysisReport;
  actions?: React.ReactNode;
}) {
  const t = useTranslations("Report.sections");
  const tSummary = useTranslations("Report.summary");
  const locale = useLocale();
  const ratingData = mapRatingProgression(report.ratingProgression, locale);
  const topicBars = mapTopicBars(report.topicStatistics);
  const difficultyBars = mapDifficultyBars(report.difficultyStatistics);

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-10 sm:px-8">
      {actions}
      <ReportHeader analysis={analysis} report={report} />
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
        <RatingProgressionChart data={ratingData} summary={ratingSummary(ratingData, tSummary)} />
      </ReportSection>

      <ReportSection
        id="topic-rates"
        index="07"
        eyebrow={t("topicEyebrow")}
        title={t("topicTitle")}
        description={t("topicDescription")}
      >
        <RateBarChart
          data={topicBars}
          summary={rateSummary(topicBars, "topic", tSummary)}
          tableCaption={t("topicCaption", { count: topicBars.length })}
          emptyTitle={t("topicEmptyTitle")}
          emptyDescription={t("topicEmptyDescription")}
        />
      </ReportSection>

      <ReportSection
        id="difficulty-rates"
        index="08"
        eyebrow={t("difficultyEyebrow")}
        title={t("difficultyTitle")}
        description={t("difficultyDescription")}
      >
        <RateBarChart
          data={difficultyBars}
          summary={rateSummary(difficultyBars, "difficulty", tSummary)}
          tableCaption={t("difficultyCaption", { count: difficultyBars.length })}
          emptyTitle={t("difficultyEmptyTitle")}
          emptyDescription={t("difficultyEmptyDescription")}
        />
      </ReportSection>

      <ReportTables report={report} />
      <ReportInterpretations interpretations={report.interpretations} />
      <ReportProvenance analysis={analysis} report={report} />
    </main>
  );
}
