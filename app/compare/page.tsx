import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { CompareView } from "@/features/compare/components/compare-view";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return {
    title: t("compareTitle"),
    description: t("compareDescription"),
    robots: { index: false },
  };
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ baseId?: string | string[]; targetId?: string | string[] }>;
}) {
  const params = await searchParams;
  const baseId = Array.isArray(params.baseId) ? params.baseId[0] : params.baseId;
  const targetId = Array.isArray(params.targetId) ? params.targetId[0] : params.targetId;
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <CompareView initialBaseId={baseId} initialTargetId={targetId} />
      </RequireAuth>
    </>
  );
}
