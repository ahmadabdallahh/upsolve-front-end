"use client";

import { useTranslations } from "next-intl";
import type { AnalysisReport } from "@/lib/api/contracts";
import { formatPercent } from "@/lib/utils";
import { EmptyState } from "@/components/ui/state-panel";
import { ReportSection } from "./report-ui";
import { formatNumber } from "../helpers";

const thClass =
  "whitespace-nowrap px-4 py-2.5 text-start font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--muted)]";
const tdClass = "px-4 py-2.5 align-top text-sm";
const rowHeadClass = "px-4 py-2.5 text-start align-top text-sm font-semibold";

function TablePanel({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        {title} <span className="text-[var(--muted)]">({count})</span>
      </h3>
      <div
        role="region"
        tabIndex={0}
        aria-label={title}
        className="overflow-x-auto border border-[var(--line)] bg-[var(--surface)]"
      >{children}</div>
    </div>
  );
}

export function ReportTables({ report }: { report: AnalysisReport }) {
  const t = useTranslations("Report.tables");
  const tCommon = useTranslations("Common");
  const { topicStatistics, difficultyStatistics, languageStatistics } = report;
  const allEmpty =
    topicStatistics.length === 0 && difficultyStatistics.length === 0 && languageStatistics.length === 0;

  return (
    <ReportSection
      id="statistics"
      index="09"
      eyebrow={t("eyebrow")}
      title={t("title")}
      description={t("description")}
    >
      {allEmpty ? (
        <EmptyState
          headingLevel={3}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
        />
      ) : (
        <div className="grid gap-8">
          <TablePanel title={t("topicTitle")} count={topicStatistics.length}>
            {topicStatistics.length === 0 ? (
              <p className="px-4 py-5 text-sm text-[var(--text-2)]">{t("topicEmpty")}</p>
            ) : (
              <table className="w-full min-w-[720px] border-collapse text-start">
                <caption className="sr-only">{t("topicCaption")}</caption>
                <thead>
                  <tr className="border-b border-[var(--line-2)]">
                    <th scope="col" className={thClass}>{t("tag")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("submissions")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("accepted")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("uniqueAttempted")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("uniqueSolved")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("solveRate")}</th>
                  </tr>
                </thead>
                <tbody className="mono-number">
                  {topicStatistics.map((row) => (
                    <tr key={row.tag} className="border-b border-[var(--line)] last:border-b-0">
                      <th scope="row" className={rowHeadClass}>{row.tag}</th>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.submissionCount)}</td>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.acceptedSubmissionCount)}</td>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.uniqueProblemsAttempted)}</td>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.uniqueProblemsSolved)}</td>
                      <td className={`${tdClass} text-end`}>{formatPercent(row.solveRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </TablePanel>

          <TablePanel title={t("difficultyTitle")} count={difficultyStatistics.length}>
            {difficultyStatistics.length === 0 ? (
              <p className="px-4 py-5 text-sm text-[var(--text-2)]">{t("difficultyEmpty")}</p>
            ) : (
              <table className="w-full min-w-[820px] border-collapse text-start">
                <caption className="sr-only">{t("difficultyCaption")}</caption>
                <thead>
                  <tr className="border-b border-[var(--line-2)]">
                    <th scope="col" className={thClass}>{t("bucket")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("minRating")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("maxExcl")}</th>
                    <th scope="col" className={thClass}>{t("unrated")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("attemptedProblems")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("solvedProblems")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("solveRate")}</th>
                  </tr>
                </thead>
                <tbody className="mono-number">
                  {difficultyStatistics.map((row) => (
                    <tr key={row.label} className="border-b border-[var(--line)] last:border-b-0">
                      <th scope="row" className={rowHeadClass}>{row.label}</th>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.minRating)}</td>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.maxRatingExclusive)}</td>
                      <td className={tdClass}>{row.isUnrated ? tCommon("yes") : tCommon("no")}</td>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.attemptedProblems)}</td>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.solvedProblems)}</td>
                      <td className={`${tdClass} text-end`}>{formatPercent(row.solveRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </TablePanel>

          <TablePanel title={t("languageTitle")} count={languageStatistics.length}>
            {languageStatistics.length === 0 ? (
              <p className="px-4 py-5 text-sm text-[var(--text-2)]">{t("languageEmpty")}</p>
            ) : (
              <table className="w-full min-w-[640px] border-collapse text-start">
                <caption className="sr-only">{t("languageCaption")}</caption>
                <thead>
                  <tr className="border-b border-[var(--line-2)]">
                    <th scope="col" className={thClass}>{t("language")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("submissions")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("accepted")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("uniqueProblemsSolved")}</th>
                    <th scope="col" className={`${thClass} text-end`}>{t("acceptanceRate")}</th>
                  </tr>
                </thead>
                <tbody className="mono-number">
                  {languageStatistics.map((row) => (
                    <tr key={row.language} className="border-b border-[var(--line)] last:border-b-0">
                      <th scope="row" className={rowHeadClass}>{row.language}</th>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.submissionCount)}</td>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.acceptedSubmissionCount)}</td>
                      <td className={`${tdClass} text-end`}>{formatNumber(row.uniqueProblemsSolved)}</td>
                      <td className={`${tdClass} text-end`}>{formatPercent(row.submissionAcceptanceRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </TablePanel>
        </div>
      )}
    </ReportSection>
  );
}
