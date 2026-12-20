"use client";

import { ArrowRight } from "@phosphor-icons/react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { SessionCtaPending } from "@/components/session-cta-pending";
import type { OpenAuth } from "./types";

export function CtaSection({
  onOpenAuth,
  authenticated,
  sessionPending = false,
}: {
  onOpenAuth: OpenAuth;
  authenticated: boolean;
  sessionPending?: boolean;
}) {
  const t = useTranslations("Landing.cta");

  return (
    <section className="cta" id="v7-cta">
      <div className="cta-shell">
        <div className="wrap cta-core">
          <p className="kicker rv">{t("kicker")}</p>
          <h2 className="rv">{t("title")}</h2>
          <p className="rv">{t("body")}</p>
          {sessionPending ? (
            <SessionCtaPending className="btn rv min-w-44" />
          ) : (
            <Link
              className="btn rv"
              href={authenticated ? "/dashboard" : "/signup"}
              onClick={(event) => {
                if (!authenticated) onOpenAuth("signup", event);
              }}
            >
              {t("button")}
              <span className="btn-ico">
                <ArrowRight size={16} weight="light" aria-hidden />
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
