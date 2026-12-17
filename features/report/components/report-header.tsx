"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatDate } from "@/lib/utils";
import type { Analysis, AnalysisReport, AnalysisStatus } from "@/lib/api/contracts";
import { formatNumber, formatSigned } from "../helpers";

const STATUS_KEYS: Record<AnalysisStatus, "pending" | "processing" | "completed" | "failed" | "cancelled"> = {
  pending: "pending",
  processing: "processing",
  completed: "completed",
  failed: "failed",
  cancelled: "cancelled",
};

function HeadlineStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-e border-[var(--line)] p-4 last:border-e-0 sm:border-b-0">
      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{label}</dt>
      <dd className="mono-number text-xl font-extrabold tracking-[-0.03em]">{value}</dd>
    </div>
  );
}

export function ReportHeader({ analysis, report }: { analysis: Analysis; report: AnalysisReport }) {
  const t = useTranslations("Report.header");
  const tStatus = useTranslations("Report.statuses");
  const locale = useLocale();
  const { profile, metadata } = report;
  const registered =
    profile.registrationTimeSeconds === null
      ? "—"
      : formatDate(new Date(profile.registrationTimeSeconds * 1000).toISOString(), { dateStyle: "medium" }, locale);

  return (
    <header className="grid gap-0 border border-[var(--line-2)] bg-[var(--surface)] shadow-[8px_8px_0_var(--shadow-color)]">
      <div className="grid gap-4 border-b border-[var(--line-2)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block size-2.5 bg-[var(--accent)]" aria-hidden />
            {t("eyebrow", { provider: metadata.source.provider })}
          </p>
          <p className="border border-[var(--line-2)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ok)]">
            {tStatus(STATUS_KEYS[analysis.status])}
          </p>
        </div>
        <div className="grid gap-2">
          <h1 className="text-[clamp(36px,6vw,68px)] font-extrabold uppercase leading-[0.92] tracking-[-0.045em] [overflow-wrap:anywhere]">
            {profile.handle}
          </h1>
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--text-2)]">
            {t("rank")} <span className="text-[var(--text)]">{profile.rank ?? "—"}</span>
            {" / "}
            {t("maxRank")} <span className="text-[var(--text)]">{profile.maxRank ?? "—"}</span>
          </p>
        </div>
        <dl className="grid gap-4 border-t border-[var(--line)] pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{t("analysisWindow")}</dt>
            <dd>
              {formatDate(metadata.analysisWindow.startAt, {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              }, locale)}{" "}
              —{" "}
              {formatDate(metadata.analysisWindow.endAt, {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              }, locale)}
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{t("generated")}</dt>
            <dd>{formatDate(metadata.generatedAt, undefined, locale)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{t("completed")}</dt>
            <dd>{formatDate(analysis.completedAt, undefined, locale)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{t("registered")}</dt>
            <dd>{registered}</dd>
          </div>
        </dl>
      </div>
      <dl className="grid grid-cols-2 gap-0 bg-[var(--surface)] sm:grid-cols-3 lg:grid-cols-5">
        <HeadlineStat label={t("rating")} value={formatNumber(profile.rating)} />
        <HeadlineStat label={t("maxRating")} value={formatNumber(profile.maxRating)} />
        <HeadlineStat label={t("contribution")} value={formatSigned(profile.contribution)} />
        <HeadlineStat label={t("friends")} value={formatNumber(profile.friendOfCount)} />
        <HeadlineStat label={t("analysisId")} value={<span dir="ltr">{analysis.id.slice(0, 8)}</span>} />
      </dl>
    </header>
  );
}
