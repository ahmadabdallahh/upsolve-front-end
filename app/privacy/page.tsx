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
      <p className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
        {t("lastUpdated")}
      </p>
      <p>{t("lead")}</p>
      <h2 id="operator">{t("operatorTitle")}</h2>
      <p>{t("operatorBody")}</p>
      <h2>{t("dataTitle")}</h2>
      <p>{t("dataBody")}</p>
      <h2 id="ai-key">{t("aiTitle")}</h2>
      <p>{t("aiBody")}</p>
      <p>{t("byokBody")}</p>
      <h2>{t("retentionTitle")}</h2>
      <p>{t("retentionBody")}</p>
      <h2>{t("cookiesTitle")}</h2>
      <p>{t("cookiesBody")}</p>
      <h2>{t("analyticsTitle")}</h2>
      <p>{t("analyticsBody")}</p>
      <h2>{t("minorsTitle")}</h2>
      <p>{t("minorsBody")}</p>
      <h2>{t("rightsTitle")}</h2>
      <p>{t("rightsBody")}</p>
    </StaticPageShell>
  );
}
