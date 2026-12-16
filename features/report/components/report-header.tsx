import { formatDate } from "@/lib/utils";
import type { Analysis, AnalysisReport } from "@/lib/api/contracts";
import { formatNumber, formatSigned } from "../helpers";

function HeadlineStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 border-b border-r border-[var(--line)] p-4 last:border-r-0 sm:border-b-0">
      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{label}</dt>
      <dd className="mono-number text-xl font-extrabold tracking-[-0.03em]">{value}</dd>
    </div>
  );
}

export function ReportHeader({ analysis, report }: { analysis: Analysis; report: AnalysisReport }) {
  const { profile, metadata } = report;
  const registered =
    profile.registrationTimeSeconds === null
      ? "—"
      : formatDate(new Date(profile.registrationTimeSeconds * 1000).toISOString(), { dateStyle: "medium" });

  return (
    <header className="grid gap-0 border border-[var(--line-2)] bg-[var(--surface)] shadow-[8px_8px_0_var(--shadow-color)]">
      <div className="grid gap-4 border-b border-[var(--line-2)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block size-2.5 bg-[var(--accent)]" aria-hidden />
            Codeforces report / {metadata.source.provider}
          </p>
          <p className="border border-[var(--line-2)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ok)]">
            {analysis.status}
          </p>
        </div>
        <div className="grid gap-2">
          <h1 className="text-[clamp(36px,6vw,68px)] font-extrabold uppercase leading-[0.92] tracking-[-0.045em] [overflow-wrap:anywhere]">
            {profile.handle}
          </h1>
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--text-2)]">
            Rank: <span className="text-[var(--text)]">{profile.rank ?? "—"}</span>
            {" / "}
            Max rank: <span className="text-[var(--text)]">{profile.maxRank ?? "—"}</span>
          </p>
        </div>
        <dl className="grid gap-4 border-t border-[var(--line)] pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">Analysis window</dt>
            <dd>
              {formatDate(metadata.analysisWindow.startAt, {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              })}{" "}
              —{" "}
              {formatDate(metadata.analysisWindow.endAt, {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              })}
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">Generated</dt>
            <dd>{formatDate(metadata.generatedAt)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">Completed</dt>
            <dd>{formatDate(analysis.completedAt)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">Registered</dt>
            <dd>{registered}</dd>
          </div>
        </dl>
      </div>
      <dl className="grid grid-cols-2 gap-0 bg-[var(--surface)] sm:grid-cols-3 lg:grid-cols-5">
        <HeadlineStat label="Rating" value={formatNumber(profile.rating)} />
        <HeadlineStat label="Max rating" value={formatNumber(profile.maxRating)} />
        <HeadlineStat label="Contribution" value={formatSigned(profile.contribution)} />
        <HeadlineStat label="Friends" value={formatNumber(profile.friendOfCount)} />
        <HeadlineStat label="Analysis ID" value={analysis.id.slice(0, 8)} />
      </dl>
    </header>
  );
}
