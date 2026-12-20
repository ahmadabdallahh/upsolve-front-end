"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LegalLinks } from "@/components/legal-links";
import { Button, buttonStyles } from "@/components/ui/button";
import { errorMessage } from "@/lib/utils";
import { confirmUnsubscribe, validateUnsubscribe } from "../api";

type Status = "loading" | "ready" | "submitting" | "success" | "error";

function readHashToken(): string | null {
  if (typeof window === "undefined") return null;
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  return params.get("token")?.trim() || null;
}

function stripTokenFromUrl() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const hadQueryToken = url.searchParams.has("token");
  const hadHashToken = url.hash.includes("token=");
  if (!hadQueryToken && !hadHashToken) return;
  url.searchParams.delete("token");
  if (hadHashToken) url.hash = "";
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

export function UnsubscribeView({ token }: { token: string | null }) {
  const t = useTranslations("Unsubscribe");
  const [resolvedToken] = useState<string | null>(() => token ?? readHashToken());
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    stripTokenFromUrl();
  }, []);

  useEffect(() => {
    if (!resolvedToken) {
      void Promise.resolve().then(() => {
        setError("missingToken");
        setStatus("error");
      });
      return;
    }
    const controller = new AbortController();
    validateUnsubscribe(resolvedToken, controller.signal)
      .then(() => setStatus("ready"))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(errorMessage(cause, t("errorFallback")));
        setStatus("error");
      });
    return () => controller.abort();
  }, [retry, resolvedToken, t]);

  async function handleConfirm() {
    if (!resolvedToken) return;
    setStatus("submitting");
    setError(null);
    try {
      await confirmUnsubscribe(resolvedToken);
      stripTokenFromUrl();
      setStatus("success");
    } catch (cause) {
      setError(errorMessage(cause, t("errorFallback")));
      setStatus("error");
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-[var(--line-2)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-5 sm:px-8">
          <span className="font-mono text-label-strong uppercase tracking-label">Upsolve</span>
          <Link
            href="/"
            className="inline-flex min-h-control items-center font-mono text-label uppercase tracking-label text-[var(--text-2)] hover:text-[var(--accent)]"
          >
            {t("home")}
          </Link>
        </div>
      </header>
      <main id="main-content" className="mx-auto grid w-full max-w-2xl gap-5 px-5 py-12 sm:px-8">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="display-title max-w-xl">{t("title")}</h1>
        {status === "loading" ? (
          <p role="status" className="text-sm leading-6 text-[var(--text-2)]">
            {t("loading")}
          </p>
        ) : status === "ready" || status === "submitting" ? (
          <div className="grid gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-4">
            <p className="text-sm leading-6 text-[var(--text-2)]">{t("confirmBody")}</p>
            <div>
              <Button
                pending={status === "submitting"}
                pendingLabel={t("submitting")}
                onClick={() => void handleConfirm()}
              >
                {t("confirm")}
              </Button>
            </div>
          </div>
        ) : status === "success" ? (
          <div role="status" className="grid gap-2 border border-[var(--accent)] p-4">
            <p className="text-base font-semibold text-[var(--text)]">{t("successTitle")}</p>
            <p className="text-sm leading-6 text-[var(--text-2)]">{t("successBody")}</p>
          </div>
        ) : (
          <div role="alert" className="grid gap-3 border border-[var(--danger)] p-4">
            <p className="text-base font-semibold text-[var(--danger)]">{t("errorTitle")}</p>
            <p className="text-sm leading-6 text-[var(--text-2)]">
              {error === "missingToken" ? t("missingTokenBody") : error}
            </p>
            {resolvedToken ? (
              <div>
                <Button
                  compact
                  variant="secondary"
                  onClick={() => {
                    setStatus("loading");
                    setError(null);
                    setRetry((value) => value + 1);
                  }}
                >
                  {t("retry")}
                </Button>
              </div>
            ) : null}
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <Link
            href="/settings?tab=account&section=preferences"
            className={buttonStyles({ compact: true })}
          >
            {t("managePreferences")}
          </Link>
          <Link href="/" className={buttonStyles({ compact: true, variant: "secondary" })}>
            {t("backHome")}
          </Link>
        </div>
        <LegalLinks className="justify-start" />
      </main>
    </div>
  );
}
