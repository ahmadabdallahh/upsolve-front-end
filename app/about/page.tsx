import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { StaticPageShell } from "@/components/static-page-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.about");
  return { title: t("eyebrow"), description: t("lead") };
}

export default async function AboutPage() {
  const t = await getTranslations("StaticPages.about");
  return (
    <StaticPageShell eyebrow={t("eyebrow")} title={t("title")}>
      <p>{t("lead")}</p>
      <h2>{t("whatTitle")}</h2>
      <p>{t("whatBody")}</p>
      <h2>{t("whoTitle")}</h2>
      <p>{t("whoBody")}</p>
      <h2>{t("icpcTitle")}</h2>
      <p>{t("icpcBody")}</p>
      <p>
        <Link href="/icpc">{t("icpcLink")}</Link>
      </p>
      <p>
        <a href="mailto:support@upsolve.xyz">support@upsolve.xyz</a>
      </p>
    </StaticPageShell>
  );
}
