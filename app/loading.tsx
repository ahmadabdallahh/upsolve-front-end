"use client";

import { useTranslations } from "next-intl";

export default function Loading() {
  const t = useTranslations("Common");
  // Light shell so public routes do not flash a dashboard-shaped skeleton.
  return (
    <main
      id="main-content"
      className="min-h-dvh bg-[var(--bg)]"
      role="status"
      aria-label={t("loadingPage")}
    />
  );
}
