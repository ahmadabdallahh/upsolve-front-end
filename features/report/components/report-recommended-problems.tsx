"use client";

import { useTranslations } from "next-intl";
import { ArrowSquareOut } from "@phosphor-icons/react";
import type { AnalysisReport } from "@/lib/api/contracts";
import { EmptyState } from "@/components/ui/state-panel";
import { ReportSection, Panel } from "./report-ui";
import { formatNumber } from "../helpers";

type RecommendedProblem = NonNullable<AnalysisReport["recommendedProblems"]>[number];

export function ReportRecommendedProblems({
  items,
}: {
  items?: AnalysisReport["recommendedProblems"];
}) {
  const t = useTranslations("Report.recommendedProblems");
  const problems = items ?? [];

  return (
    <ReportSection
      id="recommended-problems"
      index="05"
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t("description")}
    >
      {problems.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <ol aria-label={t("listLabel")} className="grid gap-4">
          {problems.map((problem: RecommendedProblem, index) => (
            <li key={`${problem.problemIdentity}-${index}`}>
              <Panel className="grid gap-4 p-5 sm:p-6">
                <article
                  aria-label={t("itemLabel", { index: index + 1, title: problem.title })}
                  className="grid gap-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mono-number grid size-8 shrink-0 place-items-center border border-[var(--line-2)] bg-[var(--bg)] font-mono text-xs text-[var(--muted)]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="grid min-w-0 gap-1">
                        <h3 className="break-words text-lg font-extrabold uppercase leading-tight tracking-[-0.02em]">
                          {problem.title}
                        </h3>
                        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                          {t("problemMeta", {
                            contestId: problem.contestId,
                            index: problem.problemIndex,
                          })}
                        </p>
                      </div>
                    </div>
                    <a
                      href={problem.url}
                      target="_blank" rel="noopener noreferrer"
                      aria-label={t("openAria", { title: problem.title })}
                      title={t("problemLinkLabel", { title: problem.title })}
                      className="inline-flex shrink-0 items-center gap-1.5 border border-[var(--line-2)] bg-[var(--bg)] px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {t("open")}
                      <ArrowSquareOut size={14} weight="light" aria-hidden />
                    </a>
                  </div>

                  <dl className="grid gap-3 border-t border-[var(--line)] pt-4 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
                    <div className="grid gap-1">
                      <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                        {t("rating")}
                      </dt>
                      <dd className="mono-number text-sm">{formatNumber(problem.rating)}</dd>
                    </div>
                    <div className="grid gap-1">
                      <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                        {t("tags")}
                      </dt>
                      <dd>
                        {problem.tags.length === 0 ? (
                          <span className="text-sm text-[var(--text-2)]">—</span>
                        ) : (
                          <ul className="flex flex-wrap gap-1.5">
                            {problem.tags.map((tag) => (
                              <li
                                key={tag}
                                className="border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-2)]"
                              >
                                {tag}
                              </li>
                            ))}
                          </ul>
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="grid gap-1 border-t border-[var(--line)] pt-3">
                    <h4 className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                      {t("reason")}
                    </h4>
                    <p className="text-sm leading-6 text-[var(--text-2)]">{problem.reason}</p>
                  </div>
                </article>
              </Panel>
            </li>
          ))}
        </ol>
      )}
    </ReportSection>
  );
}
