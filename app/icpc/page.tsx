import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { StaticPageShell } from "@/components/static-page-shell";
import { buttonStyles } from "@/components/ui/button-styles";
import { IcpcContestsList } from "@/features/icpc/components/icpc-contests-list";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.icpc");
  return { title: t("title"), description: t("lead") };
}

export default async function IcpcPage() {
  const t = await getTranslations("StaticPages.icpc");
  return (
    <StaticPageShell eyebrow={t("eyebrow")} title={t("title")}>
      <p>{t("lead")}</p>
      <IcpcContestsList />
      <p>{t("sourceNote")}</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/signup" className={buttonStyles({})}>
          {t("signupCta")}
        </Link>
        <Link href="/" className={buttonStyles({ variant: "secondary" })}>
          {t("back")}
        </Link>
      </div>
    </StaticPageShell>
  );
}
