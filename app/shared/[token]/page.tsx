import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SharedReportView } from "@/features/report/components/shared-report-view";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("SharedReport");
  return { title: t("eyebrow"), description: t("description") };
}

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <SharedReportView token={token} />;
}
