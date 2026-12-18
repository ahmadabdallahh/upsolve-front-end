import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { OAuthCallback } from "@/features/auth/components/oauth-callback";
import "@/features/auth/auth.css";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AuthPagesExtra.callback");
  return { title: t("metaTitle"), description: t("bodyError") };
}

type CallbackSearchParams = Promise<{
  status?: string | string[] | undefined;
  code?: string | string[] | undefined;
}>;

export default async function AuthCallbackPage({ searchParams }: { searchParams: CallbackSearchParams }) {
  const t = await getTranslations("AuthPagesExtra.callback");
  const params = await searchParams;
  const status = Array.isArray(params.status) ? params.status[0] : params.status;
  const code = Array.isArray(params.code) ? params.code[0] : params.code;
  const title =
    status === "success" ? t("titleSuccess") : status === "linked" ? t("titleLinked") : t("titleError");
  const description =
    status === "success" ? t("bodySuccess") : status === "linked" ? t("bodyLinked") : t("bodyError");

  return (
    <AuthPageShell eyebrow={t("metaTitle")} title={title} description={description}>
      <OAuthCallback status={status} code={code} />
    </AuthPageShell>
  );
}
