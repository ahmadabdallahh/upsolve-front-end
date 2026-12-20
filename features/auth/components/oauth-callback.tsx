"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getCsrfToken, resetCsrfToken } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { applyPreferences, preferredLandingPath } from "@/lib/preferences";
import { safeNextPath } from "@/lib/return-to";
import { getPreferences } from "@/features/account-settings/api";
import { stripQueryParams } from "@/lib/url";
import { getSessionUser, googleLinkUrl, googleLoginUrl } from "../api";
import {
  callbackErrorKey,
  callbackKind,
  clearOAuthLinkIntent,
  LINK_RETRY_CODES,
  readOAuthLinkIntent,
} from "../oauth-callback-status";
import { RETURN_TO_KEY } from "./google-button";
import { TwoFactorForm } from "./two-factor-form";

export function OAuthCallback({
  status,
  code,
  email,
  challengeToken,
}: {
  status?: string;
  code?: string;
  email?: string;
  challengeToken?: string;
}) {
  const t = useTranslations("AuthPagesExtra.callback");
  const tGoogle = useTranslations("AuthExtra.google");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [retrying, setRetrying] = useState(false);
  const [linkIntent] = useState(readOAuthLinkIntent);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState(false);
  const [landingPath, setLandingPath] = useState<string>("/dashboard");
  const kind = callbackKind(status);

  useEffect(() => {
    clearOAuthLinkIntent();
  }, [kind]);

  useEffect(() => {
    stripQueryParams(["email", "challengeToken", "token"]);
  }, []);

  useEffect(() => {
    if (kind !== "success" && kind !== "linked") return;
    let cancelled = false;
    void getSessionUser()
      .then(async (user) => {
        if (cancelled) return;
        // A new OAuth session must not inherit cached data or a pre-login CSRF token.
        resetCsrfToken();
        queryClient.removeQueries();
        queryClient.setQueryData(queryKeys.session, user);
        let preferenceLanding = preferredLandingPath();
        try {
          const data = await queryClient.fetchQuery({
            queryKey: queryKeys.preferences,
            queryFn: ({ signal }) => getPreferences(signal),
            staleTime: 0,
          });
          if (!cancelled) applyPreferences(data.preferences);
          preferenceLanding =
            data.preferences.defaultLandingPage === "settings" ? "/settings" : "/dashboard";
        } catch {
          // Fall back to locally remembered preferences when settings cannot be loaded.
        }
        if (cancelled) return;
        let remembered: string | null = null;
        try {
          remembered = safeNextPath(window.sessionStorage.getItem(RETURN_TO_KEY));
          window.sessionStorage.removeItem(RETURN_TO_KEY);
        } catch {
          remembered = null;
        }
        setLandingPath(kind === "linked" ? "/settings" : (remembered ?? preferenceLanding));
        setSessionReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setSessionError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, queryClient]);

  async function handleRetry() {
    try {
      setRetrying(true);
      const linkRetry = Boolean(linkIntent && code && LINK_RETRY_CODES.has(code));
      clearOAuthLinkIntent();
      const url = linkRetry ? googleLinkUrl(await getCsrfToken()) : googleLoginUrl();
      window.location.assign(url);
    } catch {
      setRetrying(false);
      toast.error(tGoogle("linkError"));
    }
  }

  async function handleTwoFactorVerified() {
    let remembered: string | null = null;
    try {
      remembered = safeNextPath(window.sessionStorage.getItem(RETURN_TO_KEY));
      window.sessionStorage.removeItem(RETURN_TO_KEY);
    } catch {
      remembered = null;
    }
    let preferenceLanding = preferredLandingPath();
    try {
      const data = await queryClient.fetchQuery({
        queryKey: queryKeys.preferences,
        queryFn: ({ signal }) => getPreferences(signal),
        staleTime: 0,
      });
      applyPreferences(data.preferences);
      preferenceLanding =
        data.preferences.defaultLandingPage === "settings" ? "/settings" : "/dashboard";
    } catch {
      // Use local preference fallback.
    }
    router.replace(remembered ?? preferenceLanding);
  }

  if (kind === "two_factor") {
    if (!email || !challengeToken) {
      return (
        <div className="ups-auth-panel grid gap-4">
          <p role="alert" className="ups-auth-status" data-kind="error">
            {tGoogle("callbackGeneric")}
          </p>
          <Link href="/login" className="ups-auth-submit ups-auth-link">
            {t("loginLabel")}
          </Link>
        </div>
      );
    }
    return (
      <div className="ups-auth-panel">
        <TwoFactorForm
          email={email}
          challengeToken={challengeToken}
          onVerified={() => void handleTwoFactorVerified()}
          onBack={() => router.replace("/login")}
        />
      </div>
    );
  }

  const errorKey = callbackErrorKey(code);
  const showLogin = code === "ACCOUNT_LINK_REQUIRED" || code === "AUTH_REQUIRED";

  return (
    <div className="ups-auth-panel grid gap-4">
      {kind === "error" ? (
        <p role="alert" className="ups-auth-status" data-kind="error">
          {tGoogle(errorKey)}
        </p>
      ) : null}
      {kind !== "error" && sessionError ? (
        <p role="alert" className="ups-auth-status" data-kind="error">
          {tGoogle("callbackSessionError")}
        </p>
      ) : null}
      <div className="grid gap-3">
        {kind === "error" ? (
          showLogin ? (
            <Link href="/login" className="ups-auth-submit ups-auth-link">
              {t("loginLabel")}
            </Link>
          ) : (
            <Button type="button" className="w-full" pending={retrying} onClick={handleRetry}>
              {t("retryLabel")}
            </Button>
          )
        ) : sessionError ? (
          <Button type="button" className="w-full" onClick={() => window.location.reload()}>
            {t("retryLabel")}
          </Button>
        ) : (
          <Button
            type="button"
            className="w-full"
            pending={!sessionReady}
            pendingLabel={t("checkingSession")}
            disabled={!sessionReady}
            onClick={() => router.replace(landingPath)}
          >
            {t("continueLabel")}
          </Button>
        )}
      </div>
    </div>
  );
}
