import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import "@/features/auth/auth.css";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AuthPagesExtra.forgotPassword");
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const t = await getTranslations("AuthPagesExtra.forgotPassword");

  return (
    <AuthPageShell eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
      <div className="ups-auth-panel">
        <h2>{t("panelTitle")}</h2>
        <p className="ups-auth-sub">{t("panelSub")}</p>
      </div>
      <ForgotPasswordForm />
      <p className="ups-auth-switch">
        {t("switchText")} <Link href="/login">{t("switchLink")}</Link>
      </p>
    </AuthPageShell>
  );
}
