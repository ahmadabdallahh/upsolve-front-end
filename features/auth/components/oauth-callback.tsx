"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { queryKeys } from "@/lib/api/query-keys";
import { getSessionUser, googleLoginUrl } from "../api";

const ERROR_KEYS = {
  ACCOUNT_LINK_REQUIRED: "callbackLinkRequired",
  ACCOUNT_DEACTIVATED: "callbackDeactivated",
  EMAIL_VERIFICATION_REQUIRED: "callbackVerificationRequired",
  OAUTH_EMAIL_MISMATCH: "callbackMismatch",
  RATE_LIMITED: "callbackRateLimited",
  OAUTH_FAILED: "callbackError",
} as const;

type CallbackKind = "success" | "linked" | "error";

function callbackKind(status: string | undefined): CallbackKind {
  if (status === "success") return "success";
  if (status === "linked") return "linked";
  return "error";
}

export function OAuthCallback({ status, code }: { status?: string; code?: string }) {
  const t = useTranslations("AuthPagesExtra.callback");
  const tGoogle = useTranslations("AuthExtra.google");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [retrying, setRetrying] = useState(false);
  const kind = callbackKind(status);
  const target = kind === "linked" ? "/settings" : "/dashboard";

  useEffect(() => {
    if (kind === "error") return;
    let cancelled = false;
    void getSessionUser()
      .then((user) => {
        if (!cancelled) queryClient.setQueryData(queryKeys.session, user);
      })
      .catch(() => {
        if (!cancelled) void queryClient.invalidateQueries({ queryKey: queryKeys.session });
      });
    const timer = window.setTimeout(() => router.replace(target), 1_800);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [kind, queryClient, router, target]);

  function handleRetry() {
    try {
      setRetrying(true);
      window.location.assign(googleLoginUrl());
    } catch {
      setRetrying(false);
      toast.error(tGoogle("linkError"));
    }
  }

  const title =
    kind === "success"
      ? t("titleSuccess")
      : kind === "linked"
        ? t("titleLinked")
        : t("titleError");
  const body =
    kind === "success"
      ? t("bodySuccess")
      : kind === "linked"
        ? t("bodyLinked")
        : t("bodyError");
  const errorKey = code && code in ERROR_KEYS ? ERROR_KEYS[code as keyof typeof ERROR_KEYS] : "callbackGeneric";

  return (
    <div className="ups-auth-panel grid gap-4">
      <div className="grid gap-1">
        <h2>{title}</h2>
        <p className="ups-auth-sub" role="status" aria-live="polite">{body}</p>
      </div>
      {kind === "error" ? (
        <p role="alert" className="ups-auth-status" data-kind="error">
          {tGoogle(errorKey)}
        </p>
      ) : null}
      <div className="grid gap-3">
        {kind === "error" ? (
          <Button
            type="button"
            className="w-full"
            pending={retrying}
            onClick={handleRetry}
          >
            {t("retryLabel")}
          </Button>
        ) : (
          <Button
            type="button"
            className="w-full"
            onClick={() => router.replace(target)}
          >
            {t("continueLabel")}
          </Button>
        )}
      </div>
    </div>
  );
}
