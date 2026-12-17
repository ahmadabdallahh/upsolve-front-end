"use client";

import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  const t = useTranslations("Common");
  return <PageSkeleton label={t("loadingReport")} />;
}
