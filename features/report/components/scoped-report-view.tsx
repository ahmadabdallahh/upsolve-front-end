"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { WarningCircle } from "@phosphor-icons/react";
import { Button, buttonStyles } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { ApiError } from "@/lib/api/client";
import { currentPathWithSearch, loginPath } from "@/lib/return-to";
import type { Analysis, UserRole } from "@/lib/api/contracts";
import { errorMessage } from "@/lib/utils";
import { useSessionQuery } from "@/features/auth/hooks";
import { downloadBlob } from "@/features/rbac/helpers";
import { ForbiddenPanel } from "@/features/rbac/components/role-gate";
import { resolveReportState } from "../helpers";
import { ReportContent } from "./report-content";
import {
  ReportInProgressPanel,
  ReportMissingContentPanel,
  ReportTerminatedPanel,
} from "./report-status-panel";

export function ScopedReportView({
  analysis,
  isPending,
  isError,
  error,
  refetch,
  isFetching,
  backHref,
  backLabel,
  role,
  exportBlob,
}: {
  analysis: Analysis | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
  isFetching: boolean;
  backHref: string;
  backLabel: string;
  role: UserRole;
  exportBlob: (format: "markdown" | "csv" | "pdf") => Promise<Blob>;
}) {
  const t = useTranslations("Report.view");
  const tRbac = useTranslations("Rbac");
  const router = useRouter();
  const { refetch: refetchSession } = useSessionQuery();
  const [exporting, setExporting] = useState<"markdown" | "csv" | "pdf" | null>(null);
  const [exportStatus, setExportStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null,
  );
  const status = error instanceof ApiError ? error.status : undefined;
  const sessionExpired = isError && status === 401;

  useEffect(() => {
    if (!sessionExpired) return;
    void refetchSession();
    router.replace(loginPath(currentPathWithSearch(), "expired"));
  }, [refetchSession, router, sessionExpired]);

  async function handleExport(format: "markdown" | "csv" | "pdf") {
    setExporting(format);
    setExportStatus(null);
    try {
      const blob = await exportBlob(format);
      const extension = format === "csv" ? "csv" : format === "pdf" ? "pdf" : "md";
      downloadBlob(blob, `analysis-${analysis?.id ?? "report"}.${extension}`);
      setExportStatus({ kind: "ok", text: tRbac("exported") });
    } catch (cause) {
      const message = errorMessage(cause, tRbac("exportError"));
      setExportStatus({ kind: "error", text: message });
      if (cause instanceof ApiError && cause.status === 401) {
        void refetchSession();
        router.replace(loginPath(currentPathWithSearch(), "expired"));
      }
    } finally {
      setExporting(null);
    }
  }
  const customBack = backHref !== "/dashboard";

  if (isPending) return <PageSkeleton label={t("loadingReport")} />;
  if (isError) {
    if (status === 401) return <PageSkeleton label={t("redirectingLogin")} />;
    if (status === 403) return <ForbiddenPanel role={role} homeHref="/dashboard" />;
    if (status === 404 || status === 422) {
      const invalid = status === 422;
      return (
        <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
          <div
            className="grid justify-items-start gap-4 border border-[var(--line-2)] bg-[var(--surface)] p-8"
            role="alert"
          >
            <WarningCircle size={30} weight="light" className="text-[var(--accent)]" aria-hidden />
            <p className="eyebrow">{tRbac(invalid ? "invalidEyebrow" : "notFoundEyebrow")}</p>
            <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
              {tRbac(invalid ? "invalidTitle" : "notFoundTitle")}
            </h1>
            <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
              {tRbac(invalid ? "invalidDescription" : "notFoundDescription")}
            </p>
            <Link href={backHref} className={buttonStyles({ variant: "primary" })}>
              {backLabel}
            </Link>
          </div>
        </main>
      );
    }
    return (
      <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
        <h1 className="sr-only">{t("reportSr")}</h1>
        <ErrorState
          title={t("couldNotLoad")}
          description={errorMessage(error, t("loadDescription"))}
          onRetry={() => refetch()}
          pending={isFetching}
        />
      </main>
    );
  }
  if (!analysis) return <PageSkeleton label={t("loadingReport")} />;

  const state = resolveReportState(analysis);
  if (state.kind === "loading") return <PageSkeleton label={t("loadingReport")} />;
  if (state.kind === "in-progress") {
    return (
      <ReportInProgressPanel
        analysis={analysis}
        backHref={backHref}
        backLabel={customBack ? backLabel : undefined}
      />
    );
  }
  if (state.kind === "terminated") {
    return (
      <ReportTerminatedPanel
        analysis={analysis}
        backHref={backHref}
        backLabel={customBack ? backLabel : undefined}
      />
    );
  }
  if (state.kind === "missing-content") {
    return (
      <ReportMissingContentPanel
        onRetry={() => refetch()}
        pending={isFetching}
        backHref={backHref}
        backLabel={customBack ? backLabel : undefined}
      />
    );
  }

  return (
    <div className="grid gap-0">
      <div className="mx-auto grid w-full max-w-7xl gap-3 px-5 pt-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={backHref} className={buttonStyles({ variant: "secondary", compact: true })}>
            {backLabel}
          </Link>
          <div className="flex flex-wrap gap-2">
            <Button
              compact
              variant="secondary"
              disabled={exporting !== null}
              pending={exporting === "markdown"}
              pendingLabel={tRbac("exporting")}
              onClick={() => void handleExport("markdown")}
            >
              {tRbac("exportMarkdown")}
            </Button>
            <Button
              compact
              variant="secondary"
              disabled={exporting !== null}
              pending={exporting === "csv"}
              pendingLabel={tRbac("exporting")}
              onClick={() => void handleExport("csv")}
            >
              {tRbac("exportCsv")}
            </Button>
            <Button
              compact
              variant="secondary"
              disabled={exporting !== null}
              pending={exporting === "pdf"}
              pendingLabel={tRbac("exporting")}
              onClick={() => void handleExport("pdf")}
            >
              {tRbac("exportPdf")}
            </Button>
          </div>
        </div>
        {exportStatus ? (
          <p
            role={exportStatus.kind === "error" ? "alert" : "status"}
            className={
              exportStatus.kind === "error"
                ? "border border-[var(--danger)] bg-[var(--surface)] p-2 text-xs text-[var(--danger)]"
                : "text-xs text-[var(--text-2)]"
            }
          >
            {exportStatus.text}
          </p>
        ) : null}
      </div>
      <ReportContent analysis={analysis} report={state.report} />
    </div>
  );
}
