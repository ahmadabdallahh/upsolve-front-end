"use client";

import { ArrowRight } from "@phosphor-icons/react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { SnapshotCard } from "./snapshot-card";
import type { OpenAuth } from "./types";

export function Hero({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  const t = useTranslations("Landing.hero");

  return (
    <div className="hero">
      <div className="wrap hero-in">
        <div className="hero-copy">
          <p className="kicker">{t("kicker")}</p>
          <h1>
            {t("titleBefore")}<span className="u">{t("titleAccent")}</span>{t("titleAfter")}
            <br />
            {t("titleSecondLine")}
          </h1>
          <p className="lead">
            {t("lead")}
          </p>
          <div className="cta-row">
            <Link className="btn btn-p" href="/signup" onClick={(event) => onOpenAuth("signup", event)}>
              {t("getStarted")}
              <span className="btn-ico">
                <ArrowRight size={16} weight="light" aria-hidden />
              </span>
            </Link>
            <a className="btn btn-g" href="#v7-features">
              {t("exploreFeatures")}
            </a>
          </div>
        </div>
        <div className="hero-side">
          <div className="hero-meta" aria-hidden="true">
            <span>
              {t("metaSeason")}<b>{t("metaWeek")}</b>
            </span>
            <span>
              {t("metaStatus")}<b>{t("metaActive")}</b>
            </span>
          </div>
          <SnapshotCard />
        </div>
      </div>
    </div>
  );
}
