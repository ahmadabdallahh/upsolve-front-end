"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useIcpcContestsQuery } from "@/features/contests/hooks";
import { safeExternalUrl } from "@/features/account-settings/helpers";
import { formatDate, formatDuration } from "@/lib/utils";

export function IcpcContestsList() {
  const t = useTranslations("StaticPages.icpc");
  const locale = useLocale();
  const query = useIcpcContestsQuery();

  if (query.isPending) {
    return (
      <p
        role="status"
        className="font-mono text-label uppercase tracking-label text-[var(--muted)]"
      >
        {t("loading")}
      </p>
    );
  }

  if (query.isError) {
    return (
      <div className="grid justify-items-start gap-3 border border-[var(--danger)] bg-[var(--surface)] p-5">
        <p role="alert" className="text-sm leading-6 text-[var(--text-2)]">
          {t("error")}
        </p>
        <Button
          variant="secondary"
          compact
          pending={query.isFetching}
          pendingLabel={t("retrying")}
          onClick={() => void query.refetch()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  const contests = query.data?.contests ?? [];
  if (contests.length === 0) {
    return <p className="text-sm leading-6 text-[var(--text-2)]">{t("empty")}</p>;
  }

  return (
    <ul className="grid min-w-0 gap-3">
      {contests.map((contest) => {
        const startIso =
          contest.startTimeSeconds != null
            ? new Date(contest.startTimeSeconds * 1000).toISOString()
            : null;
        return (
          <li
            key={contest.contestId}
            className="grid min-w-0 gap-2 border border-[var(--line-2)] bg-[var(--surface)] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2
                className="min-w-0 break-words text-base font-extrabold text-[var(--text)]"
                dir="ltr"
              >
                {contest.name}
              </h2>
              <span className="border border-[var(--line-2)] px-2 py-1 font-mono text-label uppercase tracking-label text-[var(--accent)]">
                {contest.phase}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-label text-[var(--muted)]">
              <span>
                {t("contestIdLabel")}: <span dir="ltr">#{contest.contestId}</span>
              </span>
              {startIso ? (
                <span>
                  {t("startLabel")}: {formatDate(startIso, undefined, locale)}
                </span>
              ) : null}
              {contest.durationSeconds != null ? (
                <span>
                  {t("durationLabel")}: {formatDuration(contest.durationSeconds)}
                </span>
              ) : null}
            </div>
            <a
              href={safeExternalUrl(contest.url) ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="justify-self-start font-mono text-label uppercase tracking-label text-[var(--accent)] underline"
              dir="ltr"
            >
              {t("openLink")}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
