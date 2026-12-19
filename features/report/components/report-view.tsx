"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSessionQuery } from "@/features/auth/hooks";
import { useAnalysis } from "@/features/analysis/hooks";
import { cancelAnalysis } from "@/features/analysis/api";
import { ApiError } from "@/lib/api/client";
import { currentPathWithSearch, loginPath } from "@/lib/return-to";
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
  const tStatusPanel = useTranslations("Report.statusPanel");
  const query = useAnalysis(analysisId);
  const router = useRouter();
  const { refetch: refetchSession } = useSessionQuery();
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(false);
  const status = query.error instanceof ApiError ? query.error.status : undefined;
  const sessionExpired = query.isError && status === 401;
  const retry = () => {
    void query.refetch();
  };

  async function handleCancel(id: string) {
    setCancelError(false);
    setCancelling(true);
    try {
      await cancelAnalysis(id);
      toast.success(tStatusPanel("cancelSuccess"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "ANALYSIS_NOT_ACTIVE") {
        toast.info(tStatusPanel("alreadyInactive"));
      } else if (cause instanceof ApiError && cause.status === 401) {
        void refetchSession();
        router.replace(loginPath(currentPathWithSearch(), "expired"));
      } else {
        setCancelError(true);
        toast.error(tStatusPanel("cancelError"));
      }
    } finally {
      setCancelling(false);
      void query.refetch();
    }
  }

  useEffect(() => {
    if (!sessionExpired) return;
    void refetchSession();
    router.replace(loginPath(currentPathWithSearch(), "expired"));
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
      return (
        <ReportInProgressPanel
          analysis={analysis}
          onCancel={() => void handleCancel(analysis.id)}
          cancelling={cancelling}
          cancelError={cancelError}
        />
      );
    case "terminated":
      return <ReportTerminatedPanel analysis={analysis} />;
    case "missing-content":
      return <ReportMissingContentPanel onRetry={retry} pending={query.isFetching} />;
    case "ready":
      return (
        <ReportContent
          analysis={analysis}
          report={state.report}
          actions={<ReportActions analysisId={analysis.id} />}
        />
      );
  }
}
