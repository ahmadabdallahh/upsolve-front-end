import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { StaticPageShell } from "@/components/static-page-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.privacy");
  return { title: t("eyebrow"), description: t("lead") };
}

export default async function PrivacyPage() {
  const t = await getTranslations("StaticPages.privacy");
  return (
    <StaticPageShell eyebrow={t("eyebrow")} title={t("title")}>
      <p>{t("lead")}</p>
      <h2>{t("dataTitle")}</h2>
      <p>{t("dataBody")}</p>
      <h2>{t("aiTitle")}</h2>
      <p>{t("aiBody")}</p>
      <h2>{t("retentionTitle")}</h2>
      <p>{t("retentionBody")}</p>
      <h2>{t("rightsTitle")}</h2>
      <p>{t("rightsBody")}</p>
    </StaticPageShell>
  );
}
