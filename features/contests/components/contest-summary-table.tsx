"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import type { ContestSummary } from "@/lib/api/contracts";
import { formatDate } from "@/lib/utils";
import { formatSigned } from "@/features/report/helpers";
import { WindowSourceBadge } from "./contest-badges";

export function ContestSummaryTable({
  contests,
  detailHref,
}: {
  contests: ContestSummary[];
  detailHref: (contest: ContestSummary) => string;
}) {
  const t = useTranslations("Contests.list");
  const locale = useLocale();

  return (
    <div role="region" tabIndex={0} aria-label={t("tableLabel")} className="w-full min-w-0 max-w-full overflow-x-auto border border-[var(--line)]">
      <table className="w-full min-w-[1080px] border-collapse text-start text-sm">
        <thead className="bg-[var(--surface-2)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-2)]">
          <tr>
            <th scope="col" className="px-3 py-3">{t("colContest")}</th>
            <th scope="col" className="px-3 py-3">{t("colDate")}</th>
            <th scope="col" className="px-3 py-3">{t("colRating")}</th>
            <th scope="col" className="px-3 py-3">{t("colRank")}</th>
            <th scope="col" className="px-3 py-3">{t("colSolved")}</th>
            <th scope="col" className="px-3 py-3">{t("colUpsolved")}</th>
            <th scope="col" className="px-3 py-3">{t("colUnsolved")}</th>
            <th scope="col" className="px-3 py-3">{t("colMissed")}</th>
            <th scope="col" className="px-3 py-3">{t("colSubmissions")}</th>
            <th scope="col" className="px-3 py-3">{t("colWindow")}</th>
            <th scope="col" className="px-3 py-3"><span className="sr-only">{t("colActions")}</span></th>
          </tr>
        </thead>
        <tbody>
          {contests.map((contest) => (
            <tr key={contest.contestId} className="border-t border-[var(--line)] align-top">
              <td className="px-3 py-3">
                <p className="font-semibold">{contest.contestName}</p>
                <p className="font-mono text-[11px] text-[var(--muted)]" dir="ltr">#{contest.contestId}</p>
              </td>
              <td className="px-3 py-3 whitespace-nowrap font-mono text-[11px] text-[var(--text-2)]">
                {formatDate(contest.date, undefined, locale)}
              </td>
              <td className="px-3 py-3 whitespace-nowrap font-mono text-[12px]">
                <span dir="ltr">{contest.ratingBefore} → {contest.ratingAfter}</span>{" "}
                <span className={contest.ratingChange >= 0 ? "text-[var(--ok)]" : "text-[var(--danger)]"} dir="ltr">
                  {formatSigned(contest.ratingChange)}
                </span>
              </td>
              <td className="px-3 py-3 font-mono text-[12px]" dir="ltr">{contest.rank ?? "—"}</td>
              <td className="px-3 py-3 font-mono text-[12px]" dir="ltr">{contest.solvedProblems}/{contest.attemptedProblems}</td>
              <td className="px-3 py-3 font-mono text-[12px]" dir="ltr">{contest.upsolvedProblems}</td>
              <td className="px-3 py-3 font-mono text-[12px]" dir="ltr">{contest.stillUnsolvedProblems}</td>
              <td className="px-3 py-3 font-mono text-[11px]">
                <span dir="ltr">{contest.missedOpportunityCount}</span>
                <span className="block text-[var(--muted)]" dir="ltr">{contest.highPriorityMissedCount}/{contest.mediumPriorityMissedCount}</span>
              </td>
              <td className="px-3 py-3 font-mono text-[12px]" dir="ltr">{contest.submissionCount}/{contest.failedSubmissionCount}</td>
              <td className="px-3 py-3"><WindowSourceBadge source={contest.windowSource} /></td>
              <td className="px-3 py-3">
                <Link href={detailHref(contest)} className={buttonStyles({ variant: "secondary", compact: true, className: "shrink-0" })}>
                  {t("viewAnalysis")}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
