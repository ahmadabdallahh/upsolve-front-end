"use client";

import { useTranslations } from "next-intl";
import { ScopedReportView } from "@/features/report/components/scoped-report-view";
import { useCoachStudentAnalysisQuery } from "@/features/rbac/hooks";
import { fetchCoachAnalysisExport } from "@/features/rbac/api";

export function CoachReportView({ studentId, analysisId }: { studentId: string; analysisId: string }) {
  const t = useTranslations("Rbac");
  const query = useCoachStudentAnalysisQuery(studentId, analysisId);

  return (
    <ScopedReportView
      analysis={query.data?.analysis}
      isPending={query.isPending}
      isError={query.isError}
      error={query.error}
      refetch={() => void query.refetch()}
      isFetching={query.isFetching}
      backHref={`/coach/students/${encodeURIComponent(studentId)}`}
      backLabel={t("backToStudent")}
      role="coach"
      exportBlob={(format) => fetchCoachAnalysisExport(studentId, analysisId, format)}
    />
  );
}
