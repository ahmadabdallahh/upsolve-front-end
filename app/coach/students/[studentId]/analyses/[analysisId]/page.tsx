import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { CoachReportView } from "@/features/coach/components/coach-report-view";
import { RoleGate } from "@/features/rbac/components/role-gate";
import { PrivilegedStepUpGate } from "@/features/rbac/step-up-gate";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("coachReportTitle"), robots: { index: false } };
}

export default async function CoachReportPage({
  params,
}: {
  params: Promise<{ studentId: string; analysisId: string }>;
}) {
  const { studentId, analysisId } = await params;
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <RoleGate role="coach">
          <PrivilegedStepUpGate>
            <CoachReportView studentId={studentId} analysisId={analysisId} />
          </PrivilegedStepUpGate>
        </RoleGate>
      </RequireAuth>
    </>
  );
}
