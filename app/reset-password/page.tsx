import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import "@/features/auth/auth.css";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AuthPagesExtra.resetPassword");
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false } };
}

type ResetSearchParams = Promise<{
  email?: string | string[] | undefined;
  token?: string | string[] | undefined;
}>;

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: ResetSearchParams;
}) {
  const t = await getTranslations("AuthPagesExtra.resetPassword");
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] : params.email;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;

  return (
    <AuthPageShell eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
      <div className="ups-auth-panel">
        <h2>{t("panelTitle")}</h2>
        <p className="ups-auth-sub">{t("panelSub")}</p>
      </div>
      <ResetPasswordForm initialEmail={email ?? ""} initialToken={token ?? ""} />
      <p className="ups-auth-switch">
        {t("switchText")} <Link href="/login">{t("switchLink")}</Link>
      </p>
    </AuthPageShell>
  );
}
