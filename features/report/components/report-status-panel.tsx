"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { WarningCircle } from "@phosphor-icons/react";
import { Button, buttonStyles } from "@/components/ui/button";
import { cn, formatDate } from "@/lib/utils";
import type { Analysis } from "@/lib/api/contracts";

const shell = "mx-auto grid w-full max-w-5xl gap-6 px-5 py-12 sm:px-8";

export function ReportLoadingPanel() {
  const t = useTranslations("Report.statusPanel");
  return (
    <main id="main-content" className={shell} role="status" aria-live="polite">
      <div className="grid justify-items-start gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-8">
        <Loader2 className="size-7 animate-spin text-[var(--accent)]" aria-hidden />
        <p className="eyebrow">{t("loadingEyebrow")}</p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em]">
          {t("loadingTitle")}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          {t("loadingBody")}
        </p>
      </div>
    </main>
  );
}

export function ReportInProgressPanel({
  analysis,
  backHref = "/dashboard",
  backLabel,
  onCancel,
  cancelling = false,
  cancelError = false,
}: {
  analysis: Analysis;
  backHref?: string;
  backLabel?: string;
  onCancel?: () => void;
  cancelling?: boolean;
  cancelError?: boolean;
}) {
  const t = useTranslations("Report.statusPanel");
  const locale = useLocale();
  const statusLabel = analysis.status === "pending" ? t("pending") : t("processing");
  const statusLower = analysis.status === "pending" ? t("pendingLower") : t("processingLower");
  return (
    <main id="main-content" className={shell} role="status" aria-live="polite">
      <div className="grid justify-items-start gap-4 border border-[var(--line-2)] bg-[var(--surface)] p-8 shadow-[8px_8px_0_var(--shadow-color)]">
        <Loader2 className="size-8 animate-spin text-[var(--accent)]" aria-hidden />
        <p className="eyebrow flex items-center gap-2">
          <span className="inline-block size-2.5 animate-pulse bg-[var(--accent)]" aria-hidden />
          {t("liveStatus")}
        </p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          {statusLabel}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          {t("inProgressBefore")} <strong className="text-[var(--text)]">{analysis.codeforcesUsername}</strong>{" "}
          {t("inProgressAfter", { status: statusLower })}
        </p>
        <dl className="grid w-full gap-3 border-t border-[var(--line)] pt-4 text-sm sm:grid-cols-3">
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("requested")}</dt>
            <dd>{formatDate(analysis.createdAt, undefined, locale)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("started")}</dt>
            <dd>{formatDate(analysis.startedAt, undefined, locale)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("analysisId")}</dt>
            <dd className="break-all font-mono text-xs">{analysis.id}</dd>
          </div>
        </dl>
        {cancelError ? (
          <p role="alert" className="border border-[var(--danger)] bg-[var(--bg)] p-3 text-sm text-[var(--danger)]">
            {t("cancelError")}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          {onCancel ? (
            <Button
              variant="secondary"
              pending={cancelling}
              pendingLabel={t("cancelling")}
              onClick={onCancel}
            >
              {t("cancelAnalysis")}
            </Button>
          ) : null}
          <Link href={backHref} className={buttonStyles({ variant: "secondary" })}>
            {backLabel ?? t("backToDashboard")}
          </Link>
        </div>
      </div>
    </main>
  );
}

export function ReportTerminatedPanel({
  analysis,
  backHref = "/dashboard",
  backLabel,
}: {
  analysis: Analysis;
  backHref?: string;
  backLabel?: string;
}) {
  const t = useTranslations("Report.statusPanel");
  const isFailed = analysis.status === "failed";
  return (
    <main id="main-content" className={shell}>
      <div className="grid justify-items-start gap-4 border border-[var(--danger)] bg-[var(--surface)] p-8" role="alert">
        <WarningCircle size={32} weight="light" className="text-[var(--danger)]" aria-hidden />
        <p className="eyebrow flex items-center gap-2">
          <span className="inline-block size-2.5 bg-[var(--danger)]" aria-hidden />
          {isFailed ? t("failed") : t("cancelled")}
        </p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          {isFailed ? t("failedTitle") : t("cancelledTitle")}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          {isFailed ? t("failedBody") : t("cancelledBody")}
        </p>
        <dl className="grid w-full gap-3 border-t border-[var(--line)] pt-4 text-sm sm:grid-cols-2">
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("errorCode")}</dt>
            <dd className="font-mono text-xs">{analysis.errorCode ?? "—"}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">{t("codeforcesHandle")}</dt>
            <dd>{analysis.codeforcesUsername}</dd>
          </div>
        </dl>
        <Link href={backHref} className={buttonStyles({ variant: backLabel ? "secondary" : "primary" })}>
          {backLabel ?? t("runNew")}
        </Link>
      </div>
    </main>
  );
}

export function ReportLinkError({ status }: { status: "not-found" | "invalid" }) {
  const t = useTranslations("Report.statusPanel");
  const notFound = status === "not-found";
  return (
    <main id="main-content" className={cn(shell, "max-w-3xl")}>
      <div className="grid justify-items-start gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-8" role="alert">
        <p className="eyebrow flex items-center gap-2">
          <span className="inline-block size-2.5 bg-[var(--accent)]" aria-hidden />
          {notFound ? t("notFoundEyebrow") : t("invalidEyebrow")}
        </p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          {notFound ? t("notFoundTitle") : t("invalidTitle")}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          {notFound ? t("notFoundBody") : t("invalidBody")}
        </p>
        <Link href="/dashboard" className={buttonStyles({ variant: "primary" })}>
          {t("backToDashboard")}
        </Link>
      </div>
    </main>
  );
}

export function ReportMissingContentPanel({
  onRetry,
  pending,
  backHref = "/dashboard",
  backLabel,
}: {
  onRetry: () => void;
  pending: boolean;
  backHref?: string;
  backLabel?: string;
}) {
  const t = useTranslations("Report.statusPanel");
  return (
    <main id="main-content" className={cn(shell, "max-w-3xl")}>
      <div className="grid justify-items-start gap-3 border border-[var(--danger)] bg-[var(--surface)] p-8" role="alert">
        <WarningCircle size={28} weight="light" className="text-[var(--danger)]" aria-hidden />
        <p className="eyebrow">{t("dataError")}</p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          {t("missingTitle")}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          {t("missingBody")}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onRetry} disabled={pending} className={buttonStyles({ variant: "secondary" })}>
            {pending ? t("retrying") : t("tryAgain")}
          </button>
          <Link href={backHref} className={buttonStyles({ variant: "ghost" })}>
            {backLabel ?? t("backToDashboard")}
          </Link>
        </div>
      </div>
    </main>
  );
}
