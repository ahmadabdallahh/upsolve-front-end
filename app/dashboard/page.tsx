import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { DashboardView } from "@/features/analysis/components/dashboard-view";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return {
    title: t("dashboardTitle"),
    description: t("dashboardDescription"),
    robots: { index: false },
  };
}

export default function DashboardPage() {
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <DashboardView />
      </RequireAuth>
    </>
  );
}
