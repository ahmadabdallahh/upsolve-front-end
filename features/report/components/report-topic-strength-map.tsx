"use client";

import { useTranslations } from "next-intl";
import type { AnalysisReport } from "@/lib/api/contracts";
import { cn, formatPercent } from "@/lib/utils";
import { ReportEmptyState, ReportSection, Panel } from "./report-ui";
import { formatNumber, formatPercentagePointDifference } from "../helpers";

type TopicStrength = NonNullable<AnalysisReport["topicStrengthMap"]>[number];
type TopicStrengthState = TopicStrength["state"];

const STATE_ORDER: TopicStrengthState[] = ["strong", "improving", "weak"];

const STATE_KEY = {
  strong: "strong",
  improving: "improving",
  weak: "weak",
} as const;

const STATE_TONE: Record<TopicStrengthState, string> = {
  strong: "border-[var(--ok)] text-[var(--ok)]",
  improving: "border-[var(--accent)] text-[var(--accent)]",
  weak: "border-[var(--danger)] text-[var(--danger)]",
};

const STATE_DOT: Record<TopicStrengthState, string> = {
  strong: "bg-[var(--ok)]",
  improving: "bg-[var(--accent)]",
  weak: "bg-[var(--danger)]",
};

export function ReportTopicStrengthMap({ items }: { items?: AnalysisReport["topicStrengthMap"] }) {
  const t = useTranslations("Report.topicStrength");
  const tReport = useTranslations("Report");
  const topics = items ?? [];
  const isLegacy = items === undefined;
  const grouped: Record<TopicStrengthState, TopicStrength[]> = {
    strong: [],
    improving: [],
    weak: [],
  };
  for (const item of topics) grouped[item.state].push(item);

  return (
    <ReportSection
      id="topic-strength"
      index="04"
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t("description")}
    >
      {topics.length === 0 ? (
        <ReportEmptyState
          title={t(isLegacy ? "emptyTitle" : "noItemsTitle")}
          description={t(isLegacy ? "emptyDescription" : "noItemsDescription")}
        />
      ) : (
        <>
          <ul aria-label={t("legendLabel")} className="flex flex-wrap gap-2">
            {STATE_ORDER.map((state) => (
              <li
                key={state}
                className="inline-flex items-center gap-2 border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm"
              >
                <span className={cn("size-2 shrink-0", STATE_DOT[state])} aria-hidden />
                <span>{t(STATE_KEY[state])}</span>
                <span dir="ltr" className="mono-number font-mono text-xs text-[var(--muted)]">
                  {grouped[state].length}
                </span>
              </li>
            ))}
          </ul>

          <div className="grid min-w-0 gap-6">
            {STATE_ORDER.filter((state) => grouped[state].length > 0).map((state) => {
              const stateLabel = t(STATE_KEY[state]);
              return (
                <section
                  key={state}
                  aria-labelledby={`topic-strength-${state}`}
                  className="grid min-w-0 gap-3"
                >
                  <h3
                    id={`topic-strength-${state}`}
                    className="font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]"
                  >
                    {t("groupLabel", { state: stateLabel, count: grouped[state].length })}
                  </h3>
                  <ul className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {grouped[state].map((item) => {
                      const tag = item.tag || t("tagFallback");
                      const metrics = [
                        { label: t("solveRate"), value: formatPercent(item.solveRate) },
                        { label: t("attempted"), value: formatNumber(item.attemptedProblems) },
                        { label: t("solved"), value: formatNumber(item.solvedProblems) },
                        { label: t("recentRate"), value: formatPercent(item.recentAcceptanceRate) },
                        {
                          label: t("earlierRate"),
                          value: formatPercent(item.earlierAcceptanceRate),
                        },
                        {
                          label: t("trend"),
                          value: formatPercentagePointDifference(item.trendDelta, t("ppUnit")),
                        },
                      ];
                      return (
                        <li
                          key={`${state}-${item.tag}`}
                          className="min-w-0"
                          aria-label={t("cardLabel", { tag, state: stateLabel })}
                        >
                          <Panel as="article" className="grid min-w-0 gap-4 p-4">
                            <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                              <h4
                                dir="ltr"
                                className="min-w-0 max-w-full break-words font-semibold"
                              >
                                {tag}
                              </h4>
                              <span
                                className={cn(
                                  "inline-flex border px-2 py-0.5 font-mono text-label-strong uppercase tracking-[0.1em]",
                                  STATE_TONE[state],
                                )}
                              >
                                {stateLabel}
                              </span>
                            </div>
                            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                              {metrics.map((metric) => (
                                <div key={metric.label} className="grid min-w-0 gap-0.5">
                                  <dt className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                                    {metric.label}
                                  </dt>
                                  <dd
                                    dir="ltr"
                                    className="mono-number min-w-0 max-w-full break-words text-sm"
                                  >
                                    {metric.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </Panel>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
          <p className="text-xs leading-5 text-[var(--muted)]">{tReport("ranksNote")}</p>
        </>
      )}
    </ReportSection>
  );
}
