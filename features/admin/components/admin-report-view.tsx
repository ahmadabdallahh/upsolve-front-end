"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { ScopedReportView } from "@/features/report/components/scoped-report-view";
import { useAdminAnalysisQuery, useAdminAnalysisStatusQuery } from "@/features/rbac/hooks";
import { fetchAdminAnalysisExport } from "@/features/rbac/api";

export function AdminReportView({ analysisId }: { analysisId: string }) {
  const t = useTranslations("Rbac");
  const query = useAdminAnalysisQuery(analysisId);
  const status = query.data?.analysis.status;
  const inProgress = status === "pending" || status === "processing";
  const statusQuery = useAdminAnalysisStatusQuery(analysisId, inProgress);
  const polledStatus = statusQuery.data?.analysis.status;
  const refetchAnalysis = query.refetch;
  const effectiveError = query.error ?? (inProgress ? statusQuery.error : null);
  const effectiveIsError = query.isError || (inProgress && statusQuery.isError);

  useEffect(() => {
    if (polledStatus && polledStatus !== status) void refetchAnalysis();
  }, [polledStatus, refetchAnalysis, status]);

  return (
    <ScopedReportView
      analysis={query.data?.analysis}
      isPending={query.isPending}
      isError={effectiveIsError}
      error={effectiveError}
      refetch={() => void refetchAnalysis()}
      isFetching={query.isFetching}
      backHref="/admin"
      backLabel={t("backToAdmin")}
      role="admin"
      exportBlob={(format) => fetchAdminAnalysisExport(analysisId, format)}
    />
  );
}
