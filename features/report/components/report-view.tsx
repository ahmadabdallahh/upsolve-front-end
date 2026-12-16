"use client";

import { useAnalysis } from "@/features/analysis/hooks";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { resolveReportState } from "../helpers";
import { ReportContent } from "./report-content";
import {
  ReportInProgressPanel,
  ReportLinkError,
  ReportMissingContentPanel,
  ReportTerminatedPanel,
} from "./report-status-panel";

export function ReportView({ analysisId }: { analysisId: string }) {
  const query = useAnalysis(analysisId);
  const retry = () => {
    void query.refetch();
  };

  if (query.isPending) {
    return <PageSkeleton label="Loading report" />;
  }

  if (query.isError) {
    const status = query.error instanceof ApiError ? query.error.status : undefined;
    if (status === 401) return <PageSkeleton label="Checking session" />;
    if (status === 404) return <ReportLinkError status="not-found" />;
    if (status === 422) return <ReportLinkError status="invalid" />;
    return (
      <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
        <ErrorState
          title="Could not load report"
          description={errorMessage(query.error, "Could not load this report. Try again.")}
          onRetry={retry}
          pending={query.isFetching}
        />
      </main>
    );
  }

  const analysis = query.data;
  if (!analysis) return <PageSkeleton label="Loading report" />;

  const state = resolveReportState(analysis);
  switch (state.kind) {
    case "loading":
      return <PageSkeleton label="Loading report" />;
    case "in-progress":
      return <ReportInProgressPanel analysis={analysis} />;
    case "terminated":
      return <ReportTerminatedPanel analysis={analysis} />;
    case "missing-content":
      return <ReportMissingContentPanel onRetry={retry} pending={query.isFetching} />;
    case "ready":
      return <ReportContent analysis={analysis} report={state.report} />;
  }
}
