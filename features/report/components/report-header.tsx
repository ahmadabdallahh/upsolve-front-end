"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatDate, formatPercent } from "@/lib/utils";
import type { Analysis, AnalysisReport, AnalysisStatus } from "@/lib/api/contracts";
import { formatNumber, formatSigned } from "../helpers";

const STATUS_KEYS: Record<
  AnalysisStatus,
  "pending" | "processing" | "completed" | "failed" | "cancelled"
> = {
  pending: "pending",
  processing: "processing",
  completed: "completed",
  failed: "failed",
  cancelled: "cancelled",
};

function HeadlineStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-e border-[var(--line)] p-4 last:border-e-0 sm:border-b-0">
      <dt className="font-mono text-label uppercase tracking-[0.12em] text-[var(--muted)]">
        {label}
      </dt>
      <dd className="mono-number text-xl font-extrabold tracking-[-0.03em]">{value}</dd>
    </div>
  );
}

export function ReportHeader({
  analysis,
  report,
  headingLevel = "h1",
}: {
  analysis: Analysis;
  report: AnalysisReport;
  headingLevel?: "h1" | "h2";
}) {
  const Heading = headingLevel;
  const t = useTranslations("Report.header");
  const tStatus = useTranslations("Report.statuses");
  const locale = useLocale();
  const { profile, metadata } = report;
  const registered =
    profile.registrationTimeSeconds === null
      ? "—"
      : formatDate(
          new Date(profile.registrationTimeSeconds * 1000).toISOString(),
          { dateStyle: "medium" },
          locale,
        );
  const topGrowth = report.weaknesses[0]?.tag ?? "—";
  const rankLabel = (rank: string | null) => {
    if (!rank) return "—";
    const key = rank.toLowerCase();
    try {
      return t(`ranks.${key}` as never) || rank;
    } catch {
      return rank;
    }
  };

  return (
    <header className="grid gap-0 border border-[var(--line-2)] bg-[var(--surface)] shadow-card">
      <div className="grid gap-4 border-b border-[var(--line-2)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block size-2.5 bg-[var(--accent)]" aria-hidden />
            {t("eyebrow", { provider: metadata.source.provider })}
          </p>
          <p className="border border-[var(--line-2)] px-2 py-1 font-mono text-label uppercase tracking-[0.12em] text-[var(--ok)]">
            {tStatus(STATUS_KEYS[analysis.status])}
          </p>
        </div>
        <div className="grid gap-2">
          <Heading className="text-[clamp(36px,6vw,68px)] font-extrabold uppercase leading-[0.92] tracking-[-0.045em] [overflow-wrap:anywhere]">
            {profile.handle}
          </Heading>
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--text-2)]">
            {t("rank")} <span className="text-[var(--text)]">{rankLabel(profile.rank)}</span>
            {" / "}
            {t("maxRank")} <span className="text-[var(--text)]">{rankLabel(profile.maxRank)}</span>
          </p>
        </div>
        <dl className="grid gap-4 border-t border-[var(--line)] pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1">
            <dt className="font-mono text-label uppercase tracking-[0.12em] text-[var(--muted)]">
              {t("analysisWindow")}
            </dt>
            <dd>
              {formatDate(
                metadata.analysisWindow.startAt,
                { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" },
                locale,
              )}{" "}
              —{" "}
              {formatDate(
                metadata.analysisWindow.endAt,
                { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" },
                locale,
              )}
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-label uppercase tracking-[0.12em] text-[var(--muted)]">
              {t("generated")}
            </dt>
            <dd>{formatDate(metadata.generatedAt, undefined, locale)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-label uppercase tracking-[0.12em] text-[var(--muted)]">
              {t("completed")}
            </dt>
            <dd>{formatDate(analysis.completedAt, undefined, locale)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-label uppercase tracking-[0.12em] text-[var(--muted)]">
              {t("registered")}
            </dt>
            <dd>{registered}</dd>
          </div>
        </dl>
      </div>
      <dl className="grid grid-cols-2 gap-0 bg-[var(--surface)] sm:grid-cols-3 lg:grid-cols-5">
        <HeadlineStat label={t("rating")} value={formatNumber(profile.rating)} />
        <HeadlineStat label={t("maxRating")} value={formatNumber(profile.maxRating)} />
        <HeadlineStat
          label={t("solveRate")}
          value={formatPercent(report.activityMetrics.uniqueProblemSolveRate)}
        />
        <HeadlineStat label={t("topGrowth")} value={<span dir="auto">{topGrowth}</span>} />
        <HeadlineStat label={t("contribution")} value={formatSigned(profile.contribution)} />
      </dl>
    </header>
  );
}
