"use client";

import { useTranslations } from "next-intl";
import { Lightbulb } from "@phosphor-icons/react";
import type { AnalysisReport } from "@/lib/api/contracts";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/state-panel";
import { ReportSection, Panel } from "./report-ui";

type Recommendation = AnalysisReport["interpretations"]["recommendations"]["items"][number];

const priorityStyles: Record<Recommendation["priority"], string> = {
  high: "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]",
  medium: "border-[var(--warn)] text-[var(--warn)]",
  low: "border-[var(--line-2)] text-[var(--muted)]",
};

const PRIORITY_KEYS: Record<
  Recommendation["priority"],
  "priorityHigh" | "priorityMedium" | "priorityLow"
> = {
  high: "priorityHigh",
  medium: "priorityMedium",
  low: "priorityLow",
};

export function ReportRecommendations({ items }: { items: Recommendation[] }) {
  const t = useTranslations("Report.recommendations");
  return (
    <ReportSection
      id="recommendations"
      index="02"
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t("description")}
    >
      {items.length === 0 ? (
        <EmptyState headingLevel={3} title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <ol className="grid gap-4">
          {items.map((item, index) => (
            <li key={`${item.title}-${item.priority}-${item.action}`} className="min-w-0">
              <Panel as="article" className="grid min-w-0 gap-4 p-5 sm:p-6">
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mono-number grid size-8 shrink-0 place-items-center border border-[var(--line-2)] bg-[var(--bg)] font-mono text-xs text-[var(--muted)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3
                      dir="auto"
                      className="min-w-0 break-words text-lg font-extrabold uppercase leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]"
                    >
                      {item.title}
                    </h3>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center border px-2 py-1 font-mono text-label-strong font-semibold uppercase tracking-[0.12em]",
                      priorityStyles[item.priority],
                    )}
                  >
                    {t("priorityLabel", { priority: t(PRIORITY_KEYS[item.priority]) })}
                  </span>
                </div>
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <div className="grid min-w-0 gap-1">
                    <h4 className="font-mono text-label-strong uppercase tracking-[0.12em] text-[var(--muted)]">
                      {t("action")}
                    </h4>
                    <p
                      dir="auto"
                      className="min-w-0 break-words text-sm leading-6 [overflow-wrap:anywhere]"
                    >
                      {item.action}
                    </p>
                  </div>
                  <div className="grid min-w-0 gap-1">
                    <h4 className="font-mono text-label-strong uppercase tracking-[0.12em] text-[var(--muted)]">
                      {t("rationale")}
                    </h4>
                    <p
                      dir="auto"
                      className="min-w-0 break-words text-sm leading-6 text-[var(--text-2)] [overflow-wrap:anywhere]"
                    >
                      {item.rationale}
                    </p>
                  </div>
                </div>
                {item.evidenceMetricPaths.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-3">
                    <Lightbulb
                      size={14}
                      weight="light"
                      className="text-[var(--accent)]"
                      aria-hidden
                    />
                    <span className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
                      {t("evidencePaths")}
                    </span>
                    {item.evidenceMetricPaths.map((path) => (
                      <code
                        key={path}
                        dir="ltr"
                        className="border border-[var(--line)] bg-[var(--bg)] px-2 py-1 font-mono text-label-strong text-[var(--text-2)]"
                      >
                        {path}
                      </code>
                    ))}
                  </div>
                ) : null}
              </Panel>
            </li>
          ))}
        </ol>
      )}
    </ReportSection>
  );
}
