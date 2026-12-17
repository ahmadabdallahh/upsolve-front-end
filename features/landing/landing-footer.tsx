"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/logo";
import type { OpenAuth } from "./types";

export function LandingFooter({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  const t = useTranslations("Landing.footer");

  return (
    <footer id="v7-about">
      <div className="wrap">
        <div className="foot">
          <div>
            <Logo className="brand" />
            <p className="fdesc">
              {t("description")}
            </p>
          </div>
          <div>
            <p className="fh">{t("product")}</p>
            <ul>
              <li>
                <a href="#v7-features">{t("features")}</a>
              </li>
              <li>
                <a href="#v7-how">{t("howItWorks")}</a>
              </li>
              <li>
                <Link href="/signup" onClick={(event) => onOpenAuth("signup", event)}>
                  {t("getStarted")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="fh">{t("company")}</p>
            <ul>
              <li>
                <a href="#v7-about">{t("about")}</a>
              </li>
              <li>
                <Link href="/login" onClick={(event) => onOpenAuth("login", event)}>
                  {t("login")}
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="fbot">
          <span>{t("copyright")}</span>
          <span>{t("designDirection")}</span>
        </div>
      </div>
    </footer>
  );
}
