"use client";

import { useTranslations } from "next-intl";
import { ScopedReportView } from "@/features/report/components/scoped-report-view";
import { useAdminAnalysisQuery } from "@/features/rbac/hooks";
import { fetchAdminAnalysisExport } from "@/features/rbac/api";

export function AdminReportView({ analysisId }: { analysisId: string }) {
  const t = useTranslations("Rbac");
  const query = useAdminAnalysisQuery(analysisId);

  return (
    <ScopedReportView
      analysis={query.data?.analysis}
      isPending={query.isPending}
      isError={query.isError}
      error={query.error}
      refetch={() => void query.refetch()}
      isFetching={query.isFetching}
      backHref="/admin"
      backLabel={t("backToAdmin")}
      role="admin"
      exportBlob={(format) => fetchAdminAnalysisExport(analysisId, format)}
    />
  );
}
