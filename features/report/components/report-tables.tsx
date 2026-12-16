import type { AnalysisReport } from "@/lib/api/contracts";
import { formatPercent } from "@/lib/utils";
import { EmptyState } from "@/components/ui/state-panel";
import { ReportSection } from "./report-ui";
import { formatNumber } from "../helpers";

const thClass =
  "whitespace-nowrap px-4 py-2.5 text-left font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--muted)]";
const tdClass = "px-4 py-2.5 align-top text-sm";
const rowHeadClass = "px-4 py-2.5 text-left align-top text-sm font-semibold";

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
      <div className="overflow-x-auto border border-[var(--line)] bg-[var(--surface)]">{children}</div>
    </div>
  );
}

export function ReportTables({ report }: { report: AnalysisReport }) {
  const { topicStatistics, difficultyStatistics, languageStatistics } = report;
  const allEmpty =
    topicStatistics.length === 0 && difficultyStatistics.length === 0 && languageStatistics.length === 0;

  return (
    <ReportSection
      id="statistics"
      index="07"
      eyebrow="Detailed tables"
      title="Topics, difficulty & languages"
      description="Stable, deterministic statistics for every tag, rating bucket, and submission language in this analysis."
    >
      {allEmpty ? (
        <EmptyState
          title="No statistics available"
          description="No topic, difficulty, or language rows were produced for this analysis window."
        />
      ) : (
        <div className="grid gap-8">
          <TablePanel title="Topic statistics" count={topicStatistics.length}>
            {topicStatistics.length === 0 ? (
              <p className="px-4 py-5 text-sm text-[var(--text-2)]">No topic statistics were produced.</p>
            ) : (
              <table className="w-full min-w-[720px] border-collapse text-left">
                <caption className="sr-only">Topic statistics by tag</caption>
                <thead>
                  <tr className="border-b border-[var(--line-2)]">
                    <th scope="col" className={thClass}>Tag</th>
                    <th scope="col" className={`${thClass} text-right`}>Submissions</th>
                    <th scope="col" className={`${thClass} text-right`}>Accepted</th>
                    <th scope="col" className={`${thClass} text-right`}>Unique attempted</th>
                    <th scope="col" className={`${thClass} text-right`}>Unique solved</th>
                    <th scope="col" className={`${thClass} text-right`}>Solve rate</th>
                  </tr>
                </thead>
                <tbody className="mono-number">
                  {topicStatistics.map((row) => (
                    <tr key={row.tag} className="border-b border-[var(--line)] last:border-b-0">
                      <th scope="row" className={rowHeadClass}>{row.tag}</th>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.submissionCount)}</td>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.acceptedSubmissionCount)}</td>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.uniqueProblemsAttempted)}</td>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.uniqueProblemsSolved)}</td>
                      <td className={`${tdClass} text-right`}>{formatPercent(row.solveRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </TablePanel>

          <TablePanel title="Difficulty statistics" count={difficultyStatistics.length}>
            {difficultyStatistics.length === 0 ? (
              <p className="px-4 py-5 text-sm text-[var(--text-2)]">No difficulty statistics were produced.</p>
            ) : (
              <table className="w-full min-w-[820px] border-collapse text-left">
                <caption className="sr-only">Difficulty statistics by rating bucket</caption>
                <thead>
                  <tr className="border-b border-[var(--line-2)]">
                    <th scope="col" className={thClass}>Bucket</th>
                    <th scope="col" className={`${thClass} text-right`}>Min rating</th>
                    <th scope="col" className={`${thClass} text-right`}>Max (excl.)</th>
                    <th scope="col" className={thClass}>Unrated</th>
                    <th scope="col" className={`${thClass} text-right`}>Attempted problems</th>
                    <th scope="col" className={`${thClass} text-right`}>Solved problems</th>
                    <th scope="col" className={`${thClass} text-right`}>Solve rate</th>
                  </tr>
                </thead>
                <tbody className="mono-number">
                  {difficultyStatistics.map((row) => (
                    <tr key={row.label} className="border-b border-[var(--line)] last:border-b-0">
                      <th scope="row" className={rowHeadClass}>{row.label}</th>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.minRating)}</td>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.maxRatingExclusive)}</td>
                      <td className={tdClass}>{row.isUnrated ? "Yes" : "No"}</td>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.attemptedProblems)}</td>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.solvedProblems)}</td>
                      <td className={`${tdClass} text-right`}>{formatPercent(row.solveRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </TablePanel>

          <TablePanel title="Language statistics" count={languageStatistics.length}>
            {languageStatistics.length === 0 ? (
              <p className="px-4 py-5 text-sm text-[var(--text-2)]">No language statistics were produced.</p>
            ) : (
              <table className="w-full min-w-[640px] border-collapse text-left">
                <caption className="sr-only">Submission language statistics</caption>
                <thead>
                  <tr className="border-b border-[var(--line-2)]">
                    <th scope="col" className={thClass}>Language</th>
                    <th scope="col" className={`${thClass} text-right`}>Submissions</th>
                    <th scope="col" className={`${thClass} text-right`}>Accepted</th>
                    <th scope="col" className={`${thClass} text-right`}>Unique problems solved</th>
                    <th scope="col" className={`${thClass} text-right`}>Acceptance rate</th>
                  </tr>
                </thead>
                <tbody className="mono-number">
                  {languageStatistics.map((row) => (
                    <tr key={row.language} className="border-b border-[var(--line)] last:border-b-0">
                      <th scope="row" className={rowHeadClass}>{row.language}</th>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.submissionCount)}</td>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.acceptedSubmissionCount)}</td>
                      <td className={`${tdClass} text-right`}>{formatNumber(row.uniqueProblemsSolved)}</td>
                      <td className={`${tdClass} text-right`}>{formatPercent(row.submissionAcceptanceRate)}</td>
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
