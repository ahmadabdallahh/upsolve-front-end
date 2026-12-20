import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHeader } from "@/features/auth/components/app-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { ContestDetailView } from "@/features/contests/components/contest-detail-view";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pages");
  return { title: t("contestDetailTitle"), robots: { index: false } };
}

export default async function ContestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ contestId: string }>;
  searchParams: Promise<{ handle?: string | string[] }>;
}) {
  const [{ contestId }, search] = await Promise.all([params, searchParams]);
  const handle = Array.isArray(search.handle) ? search.handle[0] : search.handle;
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <ContestDetailView contestId={contestId} handleParam={handle} />
      </RequireAuth>
    </>
  );
}
