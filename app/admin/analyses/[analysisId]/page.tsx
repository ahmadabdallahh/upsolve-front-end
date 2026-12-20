import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AdminReportView } from "@/features/admin/components/admin-report-view";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { RoleGate } from "@/features/rbac/components/role-gate";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("adminReportTitle"), robots: { index: false } };
}

export default async function AdminReportPage({
  params,
}: {
  params: Promise<{ analysisId: string }>;
}) {
  const { analysisId } = await params;
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <RoleGate role="admin">
          <AdminReportView analysisId={analysisId} />
        </RoleGate>
      </RequireAuth>
    </>
  );
}
