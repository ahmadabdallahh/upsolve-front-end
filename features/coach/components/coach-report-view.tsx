"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { ScopedReportView } from "@/features/report/components/scoped-report-view";
import {
  useCoachStudentAnalysisQuery,
  useCoachStudentAnalysisStatusQuery,
} from "@/features/rbac/hooks";
import { fetchCoachAnalysisExport } from "@/features/rbac/api";

export function CoachReportView({
  studentId,
  analysisId,
}: {
  studentId: string;
  analysisId: string;
}) {
  const t = useTranslations("Rbac");
  const query = useCoachStudentAnalysisQuery(studentId, analysisId);
  const status = query.data?.analysis.status;
  const inProgress = status === "pending" || status === "processing";
  const statusQuery = useCoachStudentAnalysisStatusQuery(studentId, analysisId, inProgress);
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
      backHref={`/coach/students/${encodeURIComponent(studentId)}`}
      backLabel={t("backToStudent")}
      role="coach"
      exportBlob={(format) => fetchCoachAnalysisExport(studentId, analysisId, format)}
    />
  );
}
