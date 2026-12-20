"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/logo";
import type { OpenAuth } from "./types";

export function LandingFooter({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  const t = useTranslations("Landing.footer");
  const year = new Date().getFullYear();

  return (
    <footer id="v7-about">
      <div className="wrap">
        <div className="foot">
          <div>
            <Logo className="brand" />
            <p className="fdesc">{t("description")}</p>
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
                <a href="#v7-pricing">{t("pricing")}</a>
              </li>
              <li>
                <Link href="/demo">{t("sample")}</Link>
              </li>
              <li>
                <Link href="/icpc">{t("icpc")}</Link>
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
                <Link href="/about">{t("about")}</Link>
              </li>
              <li>
                <Link href="/help">{t("help")}</Link>
              </li>
              <li>
                <Link href="/privacy">{t("privacy")}</Link>
              </li>
              <li>
                <Link href="/terms">{t("terms")}</Link>
              </li>
              <li>
                <Link href="/support">{t("support")}</Link>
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
          <span>{t("copyright", { year })}</span>
          <span>{t("tagline")}</span>
        </div>
      </div>
    </footer>
  );
}
