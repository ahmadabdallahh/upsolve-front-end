"use client";

import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  const t = useTranslations("Common");
  return <PageSkeleton label={t("loadingDashboard")} />;
}
