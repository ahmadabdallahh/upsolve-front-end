import type { Analysis, AnalysisReport } from "@/lib/api/contracts";
import { ReportHeader } from "./report-header";
import { ReportMetrics } from "./report-metrics";
import { ReportRecommendations } from "./report-recommendations";
import { ReportSignals } from "./report-signals";
import { ReportTables } from "./report-tables";
import { ReportInterpretations } from "./report-interpretations";
import { ReportProvenance } from "./report-provenance";
import { ReportSection } from "./report-ui";
import { RatingProgressionChart } from "./rating-chart";
import { RateBarChart } from "./rate-bar-chart";
import {
  buildRateSummary,
  buildRatingSummary,
  mapDifficultyBars,
  mapRatingProgression,
  mapTopicBars,
} from "../helpers";

export function ReportContent({ analysis, report }: { analysis: Analysis; report: AnalysisReport }) {
  const ratingData = mapRatingProgression(report.ratingProgression);
  const topicBars = mapTopicBars(report.topicStatistics);
  const difficultyBars = mapDifficultyBars(report.difficultyStatistics);

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-10 sm:px-8">
      <ReportHeader analysis={analysis} report={report} />
      <ReportMetrics report={report} />
      <ReportRecommendations items={report.interpretations.recommendations.items} />
      <ReportSignals strengths={report.strengths} weaknesses={report.weaknesses} />

      <ReportSection
        id="rating-progression"
        index="04"
        eyebrow="Rating progression"
        title="Contest rating over time"
        description="Rating after each rated contest, ordered by contest start time. Open the data table below the chart for exact before, after, and change values."
      >
        <RatingProgressionChart data={ratingData} summary={buildRatingSummary(ratingData)} />
      </ReportSection>

      <ReportSection
        id="topic-rates"
        index="05"
        eyebrow="Solve rates / Topics"
        title="Topic solve rates"
        description="Unique-problem solve rate per tag, sorted from highest to lowest. Groups with no attempted problems show an em dash and zero-length bar."
      >
        <RateBarChart
          data={topicBars}
          summary={buildRateSummary("topic", topicBars)}
          tableCaption={`Topic solve rates (${topicBars.length})`}
          emptyTitle="No topic data"
          emptyDescription="No topic solve-rate rows were produced for this analysis."
        />
      </ReportSection>

      <ReportSection
        id="difficulty-rates"
        index="06"
        eyebrow="Solve rates / Difficulty"
        title="Difficulty solve rates"
        description="Unique-problem solve rate per difficulty bucket, sorted from highest to lowest. Groups with no attempted problems show an em dash and zero-length bar."
      >
        <RateBarChart
          data={difficultyBars}
          summary={buildRateSummary("difficulty bucket", difficultyBars)}
          tableCaption={`Difficulty solve rates (${difficultyBars.length})`}
          emptyTitle="No difficulty data"
          emptyDescription="No difficulty solve-rate rows were produced for this analysis."
        />
      </ReportSection>

      <ReportTables report={report} />
      <ReportInterpretations interpretations={report.interpretations} />
      <ReportProvenance analysis={analysis} report={report} />
    </main>
  );
}
