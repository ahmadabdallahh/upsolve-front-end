import type { Metadata } from "next";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { SettingsScreen } from "./settings-screen";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your Upsolve account, security preferences, and AI providers.",
};

export default function SettingsPage() {
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <SettingsScreen />
      </RequireAuth>
    </>
  );
}
