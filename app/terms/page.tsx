import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { StaticPageShell } from "@/components/static-page-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.terms");
  return { title: t("eyebrow"), description: t("lead") };
}

export default async function TermsPage() {
  const t = await getTranslations("StaticPages.terms");
  return (
    <StaticPageShell eyebrow={t("eyebrow")} title={t("title")}>
      <p className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
        {t("lastUpdated")}
      </p>
      <p>{t("lead")}</p>
      <h2>{t("useTitle")}</h2>
      <p>{t("useBody")}</p>
      <h2>{t("aiTitle")}</h2>
      <p>{t("aiBody")}</p>
      <h2>{t("accountTitle")}</h2>
      <p>{t("accountBody")}</p>
      <h2>{t("operatorTitle")}</h2>
      <p>{t("operatorBody")}</p>
    </StaticPageShell>
  );
}
