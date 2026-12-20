import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { AppHeader } from "@/features/auth/components/app-header";
import { ReportView } from "@/features/report/components/report-view";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("reportTitle"), robots: { index: false } };
}

export default async function ReportPage({ params }: { params: Promise<{ analysisId: string }> }) {
  const { analysisId } = await params;
  return (
    <RequireAuth>
      <AppHeader />
      <ReportView analysisId={analysisId} />
    </RequireAuth>
  );
}
