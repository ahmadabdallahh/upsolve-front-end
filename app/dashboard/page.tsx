import type { Metadata } from "next";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { DashboardView } from "@/features/analysis/components/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Start a Codeforces analysis and review your saved analysis history.",
};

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
