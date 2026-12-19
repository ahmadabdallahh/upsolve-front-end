"use client";

import { useTranslations } from "next-intl";
import { TrendDown, TrendUp } from "@phosphor-icons/react";
import type { AnalysisReport } from "@/lib/api/contracts";
import { formatPercent } from "@/lib/utils";
import { EmptyState } from "@/components/ui/state-panel";
import { ReportSection } from "./report-ui";
import { formatNumber, formatPercentagePointDifference } from "../helpers";

type Signal = AnalysisReport["strengths"][number] | AnalysisReport["weaknesses"][number];
type SignalClassification =
  | AnalysisReport["strengths"][number]["classification"]
  | AnalysisReport["weaknesses"][number]["classification"];

const CLASSIFICATION_KEYS: Record<
  SignalClassification,
  "classificationStrength" | "classificationGrowth"
> = {
  relative_strength: "classificationStrength",
  growth_area: "classificationGrowth",
};

function SignalList({
  title,
  signals,
  tone,
  emptyText,
}: {
  title: string;
  signals: Signal[];
  tone: "strength" | "weakness";
  emptyText: string;
}) {
  const t = useTranslations("Report.signals");
  const Icon = tone === "strength" ? TrendUp : TrendDown;
  return (
    <div className="grid content-start border border-[var(--line)] bg-[var(--surface)]">
      <h3 className="flex items-center gap-2 border-b border-[var(--line-2)] px-4 py-3 font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        <Icon
          size={16}
          weight="light"
          className={tone === "strength" ? "text-[var(--ok)]" : "text-[var(--warn)]"}
          aria-hidden
        />
        {title}
        <span className="ms-auto text-[var(--muted)]">{signals.length}</span>
      </h3>
      {signals.length === 0 ? (
        <p className="px-4 py-5 text-sm leading-6 text-[var(--text-2)]">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {signals.map((signal) => (
            <li key={signal.tag} className="grid gap-3 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4
                  dir="auto"
                  className="min-w-0 break-words font-semibold [overflow-wrap:anywhere]"
                >
                  {signal.tag}
                </h4>
                <span className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
                  {t(CLASSIFICATION_KEYS[signal.classification])}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4">
                <div className="grid gap-0.5">
                  <dt className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                    {t("attempted")}
                  </dt>
                  <dd className="mono-number text-sm">
                    {formatNumber(signal.evidence.attemptedProblems)}
                  </dd>
                </div>
                <div className="grid gap-0.5">
                  <dt className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                    {t("topicRate")}
                  </dt>
                  <dd className="mono-number text-sm">
                    {formatPercent(signal.evidence.topicSolveRate)}
                  </dd>
                </div>
                <div className="grid gap-0.5">
                  <dt className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                    {t("overallRate")}
                  </dt>
                  <dd className="mono-number text-sm">
                    {formatPercent(signal.evidence.overallSolveRate)}
                  </dd>
                </div>
                <div className="grid gap-0.5">
                  <dt className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
                    {t("difference")}
                  </dt>
                  <dd className="mono-number text-sm">
                    {formatPercentagePointDifference(
                      signal.evidence.differenceFromOverall,
                      t("ppUnit"),
                    )}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ReportSignals({
  strengths,
  weaknesses,
}: {
  strengths: AnalysisReport["strengths"];
  weaknesses: AnalysisReport["weaknesses"];
}) {
  const t = useTranslations("Report.signals");
  const allEmpty = strengths.length === 0 && weaknesses.length === 0;
  return (
    <ReportSection
      id="signals"
      index="03"
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t("description")}
    >
      {allEmpty ? (
        <EmptyState headingLevel={3} title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <SignalList
            title={t("strengths")}
            signals={strengths}
            tone="strength"
            emptyText={t("emptyStrengths")}
          />
          <SignalList
            title={t("growthAreas")}
            signals={weaknesses}
            tone="weakness"
            emptyText={t("emptyGrowth")}
          />
        </div>
      )}
    </ReportSection>
  );
}
