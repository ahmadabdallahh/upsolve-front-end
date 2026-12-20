import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buttonStyles } from "@/components/ui/button-styles";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import "@/features/auth/auth.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("NotFound");
  return { title: t("metaTitle") };
}

export default async function NotFound() {
  const t = await getTranslations("NotFound");

  return (
    <AuthPageShell eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
      <div className="ups-auth-panel grid gap-4">
        <p className="ups-auth-sub">{t("description")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/" className={buttonStyles({ compact: true })}>
            {t("home")}
          </Link>
          <Link href="/dashboard" className={buttonStyles({ variant: "secondary", compact: true })}>
            {t("dashboard")}
          </Link>
        </div>
      </div>
    </AuthPageShell>
  );
}
