import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { ContestsView } from "@/features/contests/components/contests-view";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return {
    title: t("contestsTitle"),
    description: t("contestsDescription"),
    robots: { index: false },
  };
}

export default async function ContestsPage({
  searchParams,
}: {
  searchParams: Promise<{ handle?: string | string[] }>;
}) {
  const params = await searchParams;
  const handle = Array.isArray(params.handle) ? params.handle[0] : params.handle;
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <ContestsView handleParam={handle} />
      </RequireAuth>
    </>
  );
}
