"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { useSessionQuery } from "@/features/auth/hooks";
import { useAnalysis } from "@/features/analysis/hooks";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { resolveReportState } from "../helpers";
import { ReportActions } from "./report-actions";
import { ReportContent } from "./report-content";
import {
  ReportInProgressPanel,
  ReportLinkError,
  ReportMissingContentPanel,
  ReportTerminatedPanel,
} from "./report-status-panel";

export function ReportView({ analysisId }: { analysisId: string }) {
  const t = useTranslations("Report.view");
  const query = useAnalysis(analysisId);
  const router = useRouter();
  const { refetch: refetchSession } = useSessionQuery();
  const status = query.error instanceof ApiError ? query.error.status : undefined;
  const sessionExpired = query.isError && status === 401;
  const retry = () => {
    void query.refetch();
  };

  useEffect(() => {
    if (!sessionExpired) return;
    void refetchSession();
    router.replace("/login");
  }, [refetchSession, router, sessionExpired]);

  if (query.isPending) {
    return <PageSkeleton label={t("loadingReport")} />;
  }

  if (query.isError) {
    if (status === 401) return <PageSkeleton label={t("redirectingLogin")} />;
    if (status === 404) return <ReportLinkError status="not-found" />;
    if (status === 422) return <ReportLinkError status="invalid" />;
    return (
      <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
        <h1 className="sr-only">{t("reportSr")}</h1>
        <ErrorState
          title={t("couldNotLoad")}
          description={errorMessage(query.error, t("loadDescription"))}
          onRetry={retry}
          pending={query.isFetching}
        />
      </main>
    );
  }

  const analysis = query.data;
  if (!analysis) return <PageSkeleton label={t("loadingReport")} />;

  const state = resolveReportState(analysis);
  switch (state.kind) {
    case "loading":
      return <PageSkeleton label={t("loadingReport")} />;
    case "in-progress":
      return <ReportInProgressPanel analysis={analysis} />;
    case "terminated":
      return <ReportTerminatedPanel analysis={analysis} />;
    case "missing-content":
      return <ReportMissingContentPanel onRetry={retry} pending={query.isFetching} />;
    case "ready":
      return (
        <div className="grid gap-0">
          <ReportActions analysisId={analysis.id} />
          <ReportContent analysis={analysis} report={state.report} />
        </div>
      );
  }
}
