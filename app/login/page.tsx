import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import "@/features/auth/auth.css";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AuthPages.login");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    email?: string | string[];
    next?: string | string[];
    reason?: string | string[];
    verified?: string | string[];
  }>;
}) {
  const t = await getTranslations("AuthPages.login");
  const params = await searchParams;
  const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);
  const email = first(params.email) ?? "";
  const next = first(params.next);
  const reason = first(params.reason);
  const verified = first(params.verified) === "1";

  return (
    <AuthPageShell eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
      <div className="ups-auth-panel">
        <h2>{t("panelTitle")}</h2>
        <p className="ups-auth-sub">{t("panelSub")}</p>
      </div>
      <LoginForm
        initialIdentifier={email}
        initialNext={next}
        initialReason={reason}
        initialVerified={verified}
      />
      <p className="ups-auth-switch">
        {t("switchText")} <Link href="/signup">{t("switchLink")}</Link>
      </p>
    </AuthPageShell>
  );
}
