"use client";

import { useTranslations } from "next-intl";
import type { AnalysisReport } from "@/lib/api/contracts";
import { cn } from "@/lib/utils";
import { ReportSection, Panel } from "./report-ui";

type Interpretations = AnalysisReport["interpretations"];
type Classification = Interpretations["topics"]["insights"][number]["classification"];

const classificationTone: Record<Classification, string> = {
  strength: "border-[var(--ok)] text-[var(--ok)]",
  growth_area: "border-[var(--warn)] text-[var(--warn)]",
  mixed: "border-[var(--line-2)] text-[var(--text-2)]",
  insufficient_data: "border-[var(--line-2)] text-[var(--muted)]",
};

const CLASSIFICATION_KEYS: Record<
  Classification,
  | "classificationStrength"
  | "classificationGrowth"
  | "classificationMixed"
  | "classificationInsufficient"
> = {
  strength: "classificationStrength",
  growth_area: "classificationGrowth",
  mixed: "classificationMixed",
  insufficient_data: "classificationInsufficient",
};

function ClassificationBadge({ value }: { value: Classification }) {
  const t = useTranslations("Report.signals");
  return (
    <span
      className={cn(
        "inline-flex border px-2 py-0.5 font-mono text-label-strong uppercase tracking-[0.1em]",
        classificationTone[value],
      )}
    >
      {t(CLASSIFICATION_KEYS[value])}
    </span>
  );
}

function ObservationPanel({
  title,
  summary,
  observations,
  emptyText,
}: {
  title: string;
  summary: string;
  observations: { metricPath: string; observation: string }[];
  emptyText: string;
}) {
  return (
    <Panel as="article" className="grid min-w-0 content-start">
      <h3 className="border-b border-[var(--line-2)] px-4 py-3 font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        {title}
      </h3>
      <div className="grid gap-4 p-4 sm:p-5">
        <p dir="auto" className="min-w-0 break-words text-sm leading-6 [overflow-wrap:anywhere]">
          {summary}
        </p>
        {observations.length === 0 ? (
          <p
            dir="auto"
            className="min-w-0 break-words border-t border-[var(--line)] pt-4 text-sm text-[var(--text-2)] [overflow-wrap:anywhere]"
          >
            {emptyText}
          </p>
        ) : (
          <ul className="grid gap-3 border-t border-[var(--line)] pt-4">
            {observations.map((item) => (
              <li
                key={`${item.metricPath}-${item.observation}`}
                className="grid gap-1 border-s-2 border-[var(--accent)] ps-3"
              >
                <code
                  dir="ltr"
                  className="block text-start break-all font-mono text-label-strong uppercase tracking-[0.06em] text-[var(--muted)]"
                >
                  {item.metricPath}
                </code>
                <p
                  dir="auto"
                  className="min-w-0 break-words text-sm leading-6 text-[var(--text-2)] [overflow-wrap:anywhere]"
                >
                  {item.observation}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

function InsightPanel({
  title,
  summary,
  insights,
  emptyText,
  getLabel,
}: {
  title: string;
  summary: string;
  insights: {
    classification: Classification;
    explanation: string;
    tag?: string;
    bucket?: string;
  }[];
  emptyText: string;
  getLabel: (insight: { tag?: string; bucket?: string }) => string;
}) {
  return (
    <Panel as="article" className="grid min-w-0 content-start">
      <h3 className="border-b border-[var(--line-2)] px-4 py-3 font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        {title}
      </h3>
      <div className="grid gap-4 p-4 sm:p-5">
        <p dir="auto" className="min-w-0 break-words text-sm leading-6 [overflow-wrap:anywhere]">
          {summary}
        </p>
        {insights.length === 0 ? (
          <p
            dir="auto"
            className="min-w-0 break-words border-t border-[var(--line)] pt-4 text-sm text-[var(--text-2)] [overflow-wrap:anywhere]"
          >
            {emptyText}
          </p>
        ) : (
          <ul className="grid gap-3 border-t border-[var(--line)] pt-4">
            {insights.map((insight) => (
              <li
                key={`${getLabel(insight)}-${insight.classification}-${insight.explanation}`}
                className="grid min-w-0 gap-1.5"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <h4
                    dir="auto"
                    className="min-w-0 break-words font-semibold [overflow-wrap:anywhere]"
                  >
                    {getLabel(insight)}
                  </h4>
                  <ClassificationBadge value={insight.classification} />
                </div>
                <p
                  dir="auto"
                  className="min-w-0 break-words text-sm leading-6 text-[var(--text-2)] [overflow-wrap:anywhere]"
                >
                  {insight.explanation}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

export function ReportInterpretations({ interpretations }: { interpretations: Interpretations }) {
  const t = useTranslations("Report.interpretations");
  return (
    <ReportSection
      id="interpretations"
      index="10"
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t("description")}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <ObservationPanel
          title={t("performanceTitle")}
          summary={interpretations.performance.summary}
          observations={interpretations.performance.observations}
          emptyText={t("performanceEmpty")}
        />
        <ObservationPanel
          title={t("consistencyTitle")}
          summary={interpretations.consistency.summary}
          observations={interpretations.consistency.observations}
          emptyText={t("consistencyEmpty")}
        />
        <InsightPanel
          title={t("topicsTitle")}
          summary={interpretations.topics.summary}
          insights={interpretations.topics.insights}
          emptyText={t("topicsEmpty")}
          getLabel={(insight) => insight.tag ?? t("topicsFallback")}
        />
        <InsightPanel
          title={t("difficultyTitle")}
          summary={interpretations.difficulty.summary}
          insights={interpretations.difficulty.insights}
          emptyText={t("difficultyEmpty")}
          getLabel={(insight) => insight.bucket ?? t("difficultyFallback")}
        />
      </div>
    </ReportSection>
  );
}
