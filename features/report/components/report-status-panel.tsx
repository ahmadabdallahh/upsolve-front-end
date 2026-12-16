"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { WarningCircle } from "@phosphor-icons/react";
import { buttonStyles } from "@/components/ui/button";
import { cn, formatDate } from "@/lib/utils";
import type { Analysis } from "@/lib/api/contracts";

const shell = "mx-auto grid w-full max-w-5xl gap-6 px-5 py-12 sm:px-8";

export function ReportLoadingPanel() {
  return (
    <main id="main-content" className={shell} role="status" aria-live="polite">
      <div className="grid justify-items-start gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-8">
        <Loader2 className="size-7 animate-spin text-[var(--accent)]" aria-hidden />
        <p className="eyebrow">Status / Processing</p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em]">
          Analysis in progress
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          The report will appear here automatically. This page checks for updates every 3 seconds while the
          analysis is pending or processing.
        </p>
      </div>
    </main>
  );
}

export function ReportInProgressPanel({ analysis }: { analysis: Analysis }) {
  const statusLabel = analysis.status === "pending" ? "Pending" : "Processing";
  return (
    <main id="main-content" className={shell} role="status" aria-live="polite">
      <div className="grid justify-items-start gap-4 border border-[var(--line-2)] bg-[var(--surface)] p-8 shadow-[8px_8px_0_var(--shadow-color)]">
        <Loader2 className="size-8 animate-spin text-[var(--accent)]" aria-hidden />
        <p className="eyebrow flex items-center gap-2">
          <span className="inline-block size-2.5 animate-pulse bg-[var(--accent)]" aria-hidden />
          Live status
        </p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          {statusLabel}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          Analysis for <strong className="text-[var(--text)]">{analysis.codeforcesUsername}</strong> is{" "}
          {statusLabel.toLowerCase()}. This page checks again every 3 seconds and updates automatically when the
          report is ready.
        </p>
        <dl className="grid w-full gap-3 border-t border-[var(--line)] pt-4 text-sm sm:grid-cols-3">
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Requested</dt>
            <dd>{formatDate(analysis.createdAt)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Started</dt>
            <dd>{formatDate(analysis.startedAt)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Analysis ID</dt>
            <dd className="break-all font-mono text-xs">{analysis.id}</dd>
          </div>
        </dl>
        <Link href="/dashboard" className={buttonStyles({ variant: "secondary" })}>
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}

export function ReportTerminatedPanel({ analysis }: { analysis: Analysis }) {
  const isFailed = analysis.status === "failed";
  return (
    <main id="main-content" className={shell}>
      <div className="grid justify-items-start gap-4 border border-[var(--danger)] bg-[var(--surface)] p-8" role="alert">
        <WarningCircle size={32} weight="light" className="text-[var(--danger)]" aria-hidden />
        <p className="eyebrow flex items-center gap-2">
          <span className="inline-block size-2.5 bg-[var(--danger)]" aria-hidden />
          {isFailed ? "Analysis failed" : "Analysis cancelled"}
        </p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          {isFailed ? "Run did not complete" : "Run was cancelled"}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          {isFailed
            ? "This analysis failed before producing a report. Start a new analysis from your dashboard."
            : "This analysis was cancelled before producing a report. Start a new analysis from your dashboard."}
        </p>
        <dl className="grid w-full gap-3 border-t border-[var(--line)] pt-4 text-sm sm:grid-cols-2">
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Error code</dt>
            <dd className="font-mono text-xs">{analysis.errorCode ?? "—"}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Codeforces handle</dt>
            <dd>{analysis.codeforcesUsername}</dd>
          </div>
        </dl>
        <Link href="/dashboard" className={buttonStyles({ variant: "primary" })}>
          Run a new analysis
        </Link>
      </div>
    </main>
  );
}

export function ReportLinkError({ status }: { status: "not-found" | "invalid" }) {
  const notFound = status === "not-found";
  return (
    <main id="main-content" className={cn(shell, "max-w-3xl")}>
      <div className="grid justify-items-start gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-8" role="alert">
        <p className="eyebrow flex items-center gap-2">
          <span className="inline-block size-2.5 bg-[var(--accent)]" aria-hidden />
          {notFound ? "404 / Not found" : "422 / Invalid link"}
        </p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          {notFound ? "Report not found" : "Invalid report link"}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          {notFound
            ? "This report does not exist, or it belongs to another account. Open a report from your analysis history."
            : "The analysis ID in this link is not valid. Return to your dashboard and pick a report from your history."}
        </p>
        <Link href="/dashboard" className={buttonStyles({ variant: "primary" })}>
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}

export function ReportMissingContentPanel({ onRetry, pending }: { onRetry: () => void; pending: boolean }) {
  return (
    <main id="main-content" className={cn(shell, "max-w-3xl")}>
      <div className="grid justify-items-start gap-3 border border-[var(--danger)] bg-[var(--surface)] p-8" role="alert">
        <WarningCircle size={28} weight="light" className="text-[var(--danger)]" aria-hidden />
        <p className="eyebrow">Data error</p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          Report content missing
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          This analysis is marked completed, but the server did not include report content. Retry the request, or
          return to the dashboard.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onRetry} disabled={pending} className={buttonStyles({ variant: "secondary" })}>
            {pending ? "Retrying" : "Try again"}
          </button>
          <Link href="/dashboard" className={buttonStyles({ variant: "ghost" })}>
            Back to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
