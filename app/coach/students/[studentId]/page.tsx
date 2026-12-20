import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { CoachStudentView } from "@/features/coach/components/coach-student-view";
import { RoleGate } from "@/features/rbac/components/role-gate";
import { PrivilegedStepUpGate } from "@/features/rbac/step-up-gate";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("coachStudentTitle"), robots: { index: false } };
}

export default async function CoachStudentPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <RoleGate role="coach">
          <PrivilegedStepUpGate>
            <CoachStudentView studentId={studentId} />
          </PrivilegedStepUpGate>
        </RoleGate>
      </RequireAuth>
    </>
  );
}
