import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { OAuthCallback } from "@/features/auth/components/oauth-callback";
import { CALLBACK_COPY_KEYS, callbackKind } from "@/features/auth/oauth-callback-status";
import "@/features/auth/auth.css";

export const instant = false;

type CallbackSearchParams = Promise<{
  status?: string | string[] | undefined;
  code?: string | string[] | undefined;
  email?: string | string[] | undefined;
  challengeToken?: string | string[] | undefined;
}>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: CallbackSearchParams;
}): Promise<Metadata> {
  const t = await getTranslations("AuthPagesExtra.callback");
  const params = await searchParams;
  const copy = CALLBACK_COPY_KEYS[callbackKind(first(params.status))];
  return { title: t("metaTitle"), description: t(copy.body), robots: { index: false } };
}

export default async function AuthCallbackPage({
  searchParams,
}: {
  searchParams: CallbackSearchParams;
}) {
  const t = await getTranslations("AuthPagesExtra.callback");
  const params = await searchParams;
  const status = first(params.status);
  const code = first(params.code);
  const email = first(params.email);
  const challengeToken = first(params.challengeToken);
  const copy = CALLBACK_COPY_KEYS[callbackKind(status)];

  return (
    <AuthPageShell eyebrow={t("metaTitle")} title={t(copy.title)} description={t(copy.body)}>
      <OAuthCallback status={status} code={code} email={email} challengeToken={challengeToken} />
    </AuthPageShell>
  );
}
