import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { StaticPageShell } from "@/components/static-page-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.support");
  return { title: t("eyebrow"), description: t("lead") };
}

export default async function SupportPage() {
  const t = await getTranslations("StaticPages.support");
  return (
    <StaticPageShell eyebrow={t("eyebrow")} title={t("title")}>
      <p>{t("lead")}</p>
      <p>{t("body")}</p>
      <p>
        <a href="mailto:support@upsolve.xyz">support@upsolve.xyz</a>
      </p>
      <p>
        <a href="/help">{t("helpLink")}</a>
      </p>
    </StaticPageShell>
  );
}
