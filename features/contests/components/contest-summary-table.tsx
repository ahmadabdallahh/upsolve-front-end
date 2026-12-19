"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button";
import type { ContestSummary } from "@/lib/api/contracts";
import { formatDate } from "@/lib/utils";
import { formatSigned } from "@/features/report/helpers";
import { WindowSourceBadge } from "./contest-badges";

type SortKey = "date" | "ratingChange" | "missed";

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return mobile;
}

function changeTone(change: number) {
  return change > 0
    ? "text-[var(--ok)]"
    : change < 0
      ? "text-[var(--danger)]"
      : "text-[var(--muted)]";
}

export function ContestSummaryTable({
  contests,
  detailHref,
}: {
  contests: ContestSummary[];
  detailHref: (contest: ContestSummary) => string;
}) {
  const t = useTranslations("Contests.list");
  const locale = useLocale();
  const isMobile = useIsMobile();
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const sorted = useMemo(() => {
    const list = [...contests];
    if (sortKey === "date") list.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    if (sortKey === "ratingChange") list.sort((a, b) => b.ratingChange - a.ratingChange);
    if (sortKey === "missed")
      list.sort((a, b) => b.missedOpportunityCount - a.missedOpportunityCount);
    return list;
  }, [contests, sortKey]);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <label
          htmlFor="contests-sort"
          className="font-mono text-label-strong font-semibold uppercase tracking-label text-[var(--text-2)]"
        >
          {t("sortLabel")}
        </label>
        <select
          id="contests-sort"
          value={sortKey}
          onChange={(event) => setSortKey(event.target.value as SortKey)}
          className="h-11 border border-[var(--line-2)] bg-[var(--surface)] px-2 font-mono text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
        >
          <option value="date">{t("sortDate")}</option>
          <option value="ratingChange">{t("sortRatingChange")}</option>
          <option value="missed">{t("sortMissed")}</option>
        </select>
      </div>

      {isMobile ? (
        <ul aria-label={t("tableLabel")} className="grid gap-3">
          {sorted.map((contest) => (
            <li
              key={contest.contestId}
              className="grid gap-3 border border-[var(--line)] bg-[var(--surface)] p-4"
            >
              <div className="grid gap-1">
                <Link
                  href={detailHref(contest)}
                  className="font-semibold text-[var(--accent)] underline underline-offset-4"
                >
                  {contest.contestName}
                </Link>
                <p className="font-mono text-label text-[var(--muted)]" dir="ltr">
                  #{contest.contestId} · {formatDate(contest.date, undefined, locale)}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 font-mono text-label">
                <span dir="ltr" className={changeTone(contest.ratingChange)}>
                  {contest.ratingBefore} → {contest.ratingAfter} (
                  {formatSigned(contest.ratingChange)})
                </span>
                <span>
                  {t("solvedAttempted", {
                    solved: contest.solvedProblems,
                    attempted: contest.attemptedProblems,
                  })}
                </span>
                <span>
                  {t("missedCount", {
                    count: contest.missedOpportunityCount,
                    high: contest.highPriorityMissedCount,
                    medium: contest.mediumPriorityMissedCount,
                  })}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <WindowSourceBadge source={contest.windowSource} />
                <Link
                  href={detailHref(contest)}
                  className={buttonStyles({
                    variant: "secondary",
                    compact: true,
                    className: "shrink-0",
                  })}
                >
                  {t("viewAnalysis")}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div
          role="region"
          tabIndex={0}
          aria-label={t("tableLabel")}
          className="w-full min-w-0 max-w-full overflow-x-auto border border-[var(--line)]"
        >
          <table className="w-full min-w-[1080px] border-collapse text-start text-sm">
            <thead className="bg-[var(--surface-2)] font-mono text-label-strong uppercase tracking-label text-[var(--text-2)]">
              <tr>
                <th scope="col" className="px-3 py-3">
                  {t("colContest")}
                </th>
                <th scope="col" className="px-3 py-3">
                  {t("colDate")}
                </th>
                <th scope="col" className="px-3 py-3">
                  {t("colRating")}
                </th>
                <th scope="col" className="px-3 py-3">
                  {t("colRank")}
                </th>
                <th scope="col" className="px-3 py-3">
                  {t("colSolved")}
                </th>
                <th scope="col" className="px-3 py-3">
                  {t("colUpsolved")}
                </th>
                <th scope="col" className="px-3 py-3">
                  {t("colUnsolved")}
                </th>
                <th scope="col" className="px-3 py-3">
                  {t("colMissed")}
                </th>
                <th scope="col" className="px-3 py-3">
                  {t("colSubmissions")}
                </th>
                <th scope="col" className="px-3 py-3">
                  {t("colWindow")}
                </th>
                <th scope="col" className="px-3 py-3">
                  <span className="sr-only">{t("colActions")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((contest) => (
                <tr key={contest.contestId} className="border-t border-[var(--line)] align-top">
                  <td className="px-3 py-3">
                    <Link
                      href={detailHref(contest)}
                      className="font-semibold text-[var(--accent)] underline underline-offset-4"
                    >
                      {contest.contestName}
                    </Link>
                    <p className="font-mono text-label text-[var(--muted)]" dir="ltr">
                      #{contest.contestId}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-label text-[var(--text-2)]">
                    {formatDate(contest.date, undefined, locale)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-label">
                    <span dir="ltr">
                      {contest.ratingBefore} → {contest.ratingAfter}
                    </span>{" "}
                    <span className={changeTone(contest.ratingChange)} dir="ltr">
                      {formatSigned(contest.ratingChange)}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-label" dir="ltr">
                    {contest.rank ?? "—"}
                  </td>
                  <td className="px-3 py-3 font-mono text-label" dir="ltr">
                    {t("solvedAttempted", {
                      solved: contest.solvedProblems,
                      attempted: contest.attemptedProblems,
                    })}
                  </td>
                  <td className="px-3 py-3 font-mono text-label" dir="ltr">
                    {contest.upsolvedProblems}
                  </td>
                  <td className="px-3 py-3 font-mono text-label" dir="ltr">
                    {contest.stillUnsolvedProblems}
                  </td>
                  <td className="px-3 py-3 font-mono text-label">
                    <span dir="ltr">{contest.missedOpportunityCount}</span>
                    <span className="block text-[var(--muted)]" dir="ltr">
                      {t("prioritySplit", {
                        high: contest.highPriorityMissedCount,
                        medium: contest.mediumPriorityMissedCount,
                      })}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-label" dir="ltr">
                    {t("submissionsFailed", {
                      submissions: contest.submissionCount,
                      failed: contest.failedSubmissionCount,
                    })}
                  </td>
                  <td className="px-3 py-3">
                    <WindowSourceBadge source={contest.windowSource} />
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={detailHref(contest)}
                      className={buttonStyles({
                        variant: "secondary",
                        compact: true,
                        className: "shrink-0",
                      })}
                    >
                      {t("viewAnalysis")}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
