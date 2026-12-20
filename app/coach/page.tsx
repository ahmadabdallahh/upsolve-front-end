import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { CoachStudentsView } from "@/features/coach/components/coach-students-view";
import { RoleGate } from "@/features/rbac/components/role-gate";
import { PrivilegedStepUpGate } from "@/features/rbac/step-up-gate";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("coachTitle"), description: t("coachDescription"), robots: { index: false } };
}

export default function CoachPage() {
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <RoleGate role="coach">
          <PrivilegedStepUpGate>
            <CoachStudentsView />
          </PrivilegedStepUpGate>
        </RoleGate>
      </RequireAuth>
    </>
  );
}
