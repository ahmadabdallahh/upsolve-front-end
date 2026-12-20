"use client";

import { ArrowRight } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SessionCtaPending } from "@/components/session-cta-pending";
import { Button } from "@/components/ui/button";
import { useValidationMessage } from "@/components/use-validation-message";
import { codeforcesHandleSchema } from "@/features/analysis/schemas";
import { SnapshotCard } from "./snapshot-card";
import type { OpenAuth } from "./types";

export function Hero({
  onOpenAuth,
  authenticated,
  sessionPending = false,
}: {
  onOpenAuth: OpenAuth;
  authenticated: boolean;
  sessionPending?: boolean;
}) {
  const t = useTranslations("Landing.hero");
  const tHeader = useTranslations("LandingHeader");
  const translate = useValidationMessage();
  const router = useRouter();
  const [handle, setHandle] = useState("");
  const [handleError, setHandleError] = useState<string | null>(null);

  function tryHandle(event: React.FormEvent) {
    event.preventDefault();
    const clean = handle.trim();
    if (!clean) {
      setHandleError(null);
      router.push("/demo");
      return;
    }
    const parsed = codeforcesHandleSchema.safeParse(clean);
    if (!parsed.success) {
      setHandleError(
        parsed.error.issues[0]?.message ?? "Use letters, numbers, underscores, or hyphens.",
      );
      return;
    }
    setHandleError(null);
    router.push(`/demo?handle=${encodeURIComponent(parsed.data)}`);
  }

  return (
    <div className="hero">
      <div className="wrap hero-in">
        <div className="hero-copy">
          <p className="kicker">{t("kicker")}</p>
          <p className="hero-free">{t("freeNote")}</p>
          <h1>
            {t("titleBefore")}
            <span className="u">{t("titleAccent")}</span>
            {t("titleAfter")} <br />
            {t("titleSecondLine")}
          </h1>
          <p className="lead">{t("lead")}</p>
          <form
            onSubmit={tryHandle}
            className="mt-7 grid max-w-lg gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
          >
            <label htmlFor="landing-handle" className="sr-only">
              {t("handleLabel")}
            </label>
            <input
              id="landing-handle"
              value={handle}
              onChange={(event) => {
                setHandle(event.target.value);
                if (handleError) setHandleError(null);
              }}
              placeholder={t("handlePlaceholder")}
              dir="ltr"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={24}
              aria-invalid={handleError ? true : undefined}
              aria-describedby={handleError ? "landing-handle-error" : undefined}
              className="h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 font-mono text-sm text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
            />
            <Button type="submit">{t("trySample")}</Button>
            {handleError ? (
              <p
                id="landing-handle-error"
                role="alert"
                className="font-mono text-xs leading-5 text-[var(--danger)] sm:col-span-2"
              >
                {translate(handleError)}
              </p>
            ) : null}
          </form>
          <div className="cta-row">
            {sessionPending ? (
              <SessionCtaPending className="btn btn-p min-w-44" />
            ) : (
              <Link
                className="btn btn-p"
                href={authenticated ? "/dashboard" : "/signup"}
                onClick={(event) => {
                  if (!authenticated) onOpenAuth("signup", event);
                }}
              >
                {authenticated ? tHeader("openDashboard") : t("getStarted")}
                <span className="btn-ico">
                  <ArrowRight size={16} weight="light" aria-hidden />
                </span>
              </Link>
            )}
            <a className="btn btn-g" href="#v7-features">
              {t("exploreFeatures")}
            </a>
            <Link className="btn btn-g" href="/demo">
              {t("sampleReport")}
            </Link>
          </div>
        </div>
        <div className="hero-side">
          <div className="hero-meta" aria-hidden="true">
            <span>
              {t("metaSeason")}
              <b>{t("metaWeek")}</b>
            </span>
            <span>
              {t("metaStatus")}
              <b>{t("metaActive")}</b>
            </span>
          </div>
          <SnapshotCard />
        </div>
      </div>
    </div>
  );
}
