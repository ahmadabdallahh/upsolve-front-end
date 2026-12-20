import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { SettingsScreen, type SettingsTab } from "./settings-screen";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return {
    title: t("settingsTitle"),
    description: t("settingsDescription"),
    robots: { index: false },
  };
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const params = await searchParams;
  const tab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const initialTab: SettingsTab = tab === "ai" ? "ai" : "account";
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <SettingsScreen initialTab={initialTab} />
      </RequireAuth>
    </>
  );
}
