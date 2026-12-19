"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { queryKeys } from "@/lib/api/query-keys";
import { applyPreferences, preferredLandingPath } from "@/lib/preferences";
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
        // A new OAuth session must not inherit cached data from the previous account.
        queryClient.removeQueries();
        queryClient.setQueryData(queryKeys.session, user);
        try {
          const data = await queryClient.fetchQuery({
            queryKey: queryKeys.preferences,
            queryFn: getPreferences,
            staleTime: 0,
          });
          if (!cancelled) applyPreferences(data.preferences);
        } catch {
          // Fall back to locally remembered preferences when settings cannot be loaded.
        }
      })
      .catch(() => {
        if (!cancelled) void queryClient.invalidateQueries({ queryKey: queryKeys.session });
      });
    return () => {
      cancelled = true;
    };
  }, [kind, queryClient]);

  function handleRetry() {
    try {
      setRetrying(true);
      clearOAuthLinkIntent();
      const url = linkIntent && code && LINK_RETRY_CODES.has(code) ? googleLinkUrl() : googleLoginUrl();
      window.location.assign(url);
    } catch {
      setRetrying(false);
      toast.error(tGoogle("linkError"));
    }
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
          onVerified={() => router.replace(preferredLandingPath())}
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
      <div className="grid gap-3">
        {kind === "error" ? (
          showLogin ? (
            <Link href="/login" className="ups-auth-submit ups-auth-link">
              {t("loginLabel")}
            </Link>
          ) : (
            <Button
              type="button"
              className="w-full"
              pending={retrying}
              onClick={handleRetry}
            >
              {t("retryLabel")}
            </Button>
          )
        ) : (
          <Button
            type="button"
            className="w-full"
            onClick={() => router.replace(kind === "linked" ? "/settings" : preferredLandingPath())}
          >
            {t("continueLabel")}
          </Button>
        )}
      </div>
    </div>
  );
}
