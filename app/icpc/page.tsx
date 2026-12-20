import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { StaticPageShell } from "@/components/static-page-shell";
import { SessionCtaLink } from "@/components/session-cta-link";
import { buttonStyles } from "@/components/ui/button-styles";
import { IcpcContestsList } from "@/features/icpc/components/icpc-contests-list";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.icpc");
  return { title: t("title"), description: t("lead") };
}

export default async function IcpcPage() {
  const t = await getTranslations("StaticPages.icpc");
  const tHeader = await getTranslations("LandingHeader");
  return (
    <StaticPageShell eyebrow={t("eyebrow")} title={t("title")}>
      <p>{t("lead")}</p>
      <IcpcContestsList />
      <p>{t("sourceNote")}</p>
      <div className="flex flex-wrap gap-3">
        <SessionCtaLink guestLabel={t("signupCta")} signedInLabel={tHeader("openDashboard")} />
        <Link href="/" className={buttonStyles({ variant: "secondary" })}>
          {t("back")}
        </Link>
      </div>
    </StaticPageShell>
  );
}
