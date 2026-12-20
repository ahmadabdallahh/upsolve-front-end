import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { TrainingView } from "@/features/training/components/training-view";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return {
    title: t("trainingTitle"),
    description: t("trainingDescription"),
    robots: { index: false },
  };
}

export default function TrainingPage() {
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <TrainingView />
      </RequireAuth>
    </>
  );
}
