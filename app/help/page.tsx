import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { StaticPageShell } from "@/components/static-page-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.help");
  return { title: t("eyebrow"), description: t("lead") };
}

export default async function HelpPage() {
  const t = await getTranslations("StaticPages.help");
  return (
    <StaticPageShell eyebrow={t("eyebrow")} title={t("title")}>
      <p>{t("lead")}</p>
      <h2>{t("metricsTitle")}</h2>
      <p>{t("metricsBody")}</p>
      <h2 id="ai-key">{t("aiTitle")}</h2>
      <p>{t("aiBody")}</p>
      <p>{t("keyBody")}</p>
      <h2 id="pricing">{t("pricingTitle")}</h2>
      <p>{t("pricingBody")}</p>
      <h2>{t("freshnessTitle")}</h2>
      <p>{t("freshnessBody")}</p>
      <h2>{t("supportTitle")}</h2>
      <p>{t("supportBody")}</p>
    </StaticPageShell>
  );
}
