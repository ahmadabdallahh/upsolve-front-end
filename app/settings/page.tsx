import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { SettingsScreen } from "./settings-screen";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("settingsTitle"), description: t("settingsDescription") };
}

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
