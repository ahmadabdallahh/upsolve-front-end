import type { Metadata } from "next";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { AppHeader } from "@/features/auth/components/app-header";
import { ReportView } from "@/features/report/components/report-view";

export const metadata: Metadata = {
  title: "Report",
};

export default async function ReportPage({
  params,
}: {
  params: Promise<{ analysisId: string }>;
}) {
  const { analysisId } = await params;
  return (
    <RequireAuth>
      <AppHeader />
      <ReportView analysisId={analysisId} />
    </RequireAuth>
  );
}
