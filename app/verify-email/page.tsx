import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";
import { loginPath, safeNextPath } from "@/lib/return-to";
import "@/features/auth/auth.css";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AuthPages.verify");
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false } };
}

type VerifySearchParams = Promise<{
  email?: string | string[] | undefined;
  next?: string | string[] | undefined;
}>;

async function VerifyEmailField({ searchParams }: { searchParams: VerifySearchParams }) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] : params.email;
  const next = Array.isArray(params.next) ? params.next[0] : params.next;
  return <VerifyEmailForm initialEmail={email ?? ""} initialNext={next} />;
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: VerifySearchParams;
}) {
  const t = await getTranslations("AuthPages.verify");
  const tCommon = await getTranslations("Common");
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = safeNextPath(rawNext);

  return (
    <AuthPageShell eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
      <div className="ups-auth-panel">
        <h2>{t("panelTitle")}</h2>
      </div>
      <Suspense
        fallback={
          <div role="status" aria-live="polite" aria-label={tCommon("loadingVerificationForm")}>
            <Skeleton className="mt-2 h-4 w-3/4" />
            <div className="ups-auth-form" aria-hidden>
              <div className="grid gap-2">
                <Skeleton className="h-3 w-14" />
                <Skeleton className="h-[46px] w-full" />
              </div>
              <div className="grid gap-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-[46px] w-full" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        }
      >
        <VerifyEmailField searchParams={searchParams} />
      </Suspense>
      <p className="ups-auth-switch">
        {t("switchText")} <Link href={loginPath(next)}>{t("switchLink")}</Link>
      </p>
    </AuthPageShell>
  );
}
