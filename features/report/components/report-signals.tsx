import { TrendDown, TrendUp } from "@phosphor-icons/react";
import type { AnalysisReport } from "@/lib/api/contracts";
import { formatPercent } from "@/lib/utils";
import { EmptyState } from "@/components/ui/state-panel";
import { ReportSection } from "./report-ui";
import { formatNumber, formatPercentagePointDifference } from "../helpers";

type Signal = AnalysisReport["strengths"][number] | AnalysisReport["weaknesses"][number];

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
  const Icon = tone === "strength" ? TrendUp : TrendDown;
  return (
    <div className="grid content-start border border-[var(--line)] bg-[var(--surface)]">
      <h3 className="flex items-center gap-2 border-b border-[var(--line-2)] px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        <Icon
          size={16}
          weight="light"
          className={tone === "strength" ? "text-[var(--ok)]" : "text-[var(--warn)]"}
          aria-hidden
        />
        {title}
        <span className="ml-auto text-[var(--muted)]">{signals.length}</span>
      </h3>
      {signals.length === 0 ? (
        <p className="px-4 py-5 text-sm leading-6 text-[var(--text-2)]">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {signals.map((signal) => (
            <li key={signal.tag} className="grid gap-3 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-semibold">{signal.tag}</h4>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                  {signal.classification.replaceAll("_", " ")}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4">
                <div className="grid gap-0.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">Attempted</dt>
                  <dd className="mono-number text-sm">{formatNumber(signal.evidence.attemptedProblems)}</dd>
                </div>
                <div className="grid gap-0.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">Topic rate</dt>
                  <dd className="mono-number text-sm">{formatPercent(signal.evidence.topicSolveRate)}</dd>
                </div>
                <div className="grid gap-0.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
                    Overall rate
                  </dt>
                  <dd className="mono-number text-sm">{formatPercent(signal.evidence.overallSolveRate)}</dd>
                </div>
                <div className="grid gap-0.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
                    Difference
                  </dt>
                  <dd className="mono-number text-sm">
                    {formatPercentagePointDifference(signal.evidence.differenceFromOverall)}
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
  const allEmpty = strengths.length === 0 && weaknesses.length === 0;
  return (
    <ReportSection
      id="signals"
      index="03"
      eyebrow="Evidence signals"
      title="Strengths & growth areas"
      description="Relative topic signals based on unique-problem solve rates with at least five attempted problems. These are descriptive flags, not population rankings."
    >
      {allEmpty ? (
        <EmptyState
          title="No relative signals"
          description="No topic met the sample and threshold requirements for a strength or growth-area signal in this analysis."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <SignalList
            title="Strengths"
            signals={strengths}
            tone="strength"
            emptyText="No relative strength signal met the sample and threshold requirements."
          />
          <SignalList
            title="Growth areas"
            signals={weaknesses}
            tone="weakness"
            emptyText="No growth-area signal met the sample and threshold requirements."
          />
        </div>
      )}
    </ReportSection>
  );
}
