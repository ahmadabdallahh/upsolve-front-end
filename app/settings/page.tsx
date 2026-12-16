import type { Metadata } from "next";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { SettingsView } from "@/features/ai/components/settings-view";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage AI provider API keys and default models for Upsolve analyses.",
};

export default function SettingsPage() {
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <SettingsView />
      </RequireAuth>
    </>
  );
}
