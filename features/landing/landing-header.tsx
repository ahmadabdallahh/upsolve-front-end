"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import type { User } from "@/lib/api/contracts";
import type { OpenAuth } from "./types";

export function LandingHeader({
  user,
  sessionPending = false,
  onOpenAuth,
}: {
  user?: User;
  sessionPending?: boolean;
  onOpenAuth: OpenAuth;
}) {
  const t = useTranslations("LandingHeader");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("menu-open");

    const background = Array.from(
      document.querySelectorAll<HTMLElement>(
        "header .brand, header .links, header .navr, main, footer",
      ),
    );
    const previousInert = background.map((element) => element.inert);
    background.forEach((element) => {
      element.inert = true;
    });

    const focusables = () => [
      ...Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [],
      ),
      ...Array.from(
        document.querySelectorAll<HTMLElement>(".nav-tools button:not([disabled]), #menu-btn"),
      ),
    ];
    focusables()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove("menu-open");
      background.forEach((element, index) => {
        element.inert = previousInert[index];
      });
      document.getElementById("menu-btn")?.focus();
    };
  }, [menuOpen]);

  function handleAuthClick(mode: "login" | "signup", event: React.MouseEvent<HTMLAnchorElement>) {
    setMenuOpen(false);
    onOpenAuth(mode, event);
  }

  return (
    <>
      <header>
        <div className="wrap navbar">
          <Logo className="brand" />
          <nav className="links" aria-label={t("primaryNav")}>
            <a href="#v7">{t("home")}</a>
            <a href="#v7-features">{t("features")}</a>
            <a href="#v7-how">{t("howItWorks")}</a>
            <Link href="/icpc">{t("icpc")}</Link>
            <a href="#v7-pricing">{t("pricing")}</a>
            <Link href="/about">{t("about")}</Link>
            <Link href="/help">{t("help")}</Link>
          </nav>
          <div className="navr">
            {user ? (
              <Link className="btn btn-p btn-s" href="/dashboard">
                {t("openDashboard")}
              </Link>
            ) : sessionPending ? (
              <span className="h-8 w-28 opacity-0" aria-hidden />
            ) : (
              <>
                <Link
                  className="signin"
                  href="/login"
                  onClick={(event) => handleAuthClick("login", event)}
                >
                  {t("login")}
                </Link>
                <Link
                  className="btn btn-p btn-s"
                  href="/signup"
                  onClick={(event) => handleAuthClick("signup", event)}
                >
                  {t("signup")}
                </Link>
              </>
            )}
          </div>
          <div className="nav-tools">
            <LanguageToggle />
            <ThemeToggle />
          </div>
          <button
            className="menu-btn"
            id="menu-btn"
            type="button"
            aria-label={menuOpen ? t("closeMenu") : t("openMenu")}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>
      <div
        ref={menuRef}
        className={`mobile-menu${menuOpen ? " is-open" : ""}`}
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label={t("mobileMenu")}
      >
        <nav aria-label={t("mobilePrimaryNav")}>
          <a href="#v7" onClick={() => setMenuOpen(false)}>
            {t("home")}
          </a>
          <a href="#v7-features" onClick={() => setMenuOpen(false)}>
            {t("features")}
          </a>
          <a href="#v7-how" onClick={() => setMenuOpen(false)}>
            {t("howItWorks")}
          </a>
          <Link href="/icpc" onClick={() => setMenuOpen(false)}>
            {t("icpc")}
          </Link>
          <a href="#v7-pricing" onClick={() => setMenuOpen(false)}>
            {t("pricing")}
          </a>
          <Link href="/about" onClick={() => setMenuOpen(false)}>
            {t("about")}
          </Link>
          <Link href="/help" onClick={() => setMenuOpen(false)}>
            {t("help")}
          </Link>
          {user ? (
            <Link className="small" href="/dashboard" onClick={() => setMenuOpen(false)}>
              {t("openDashboard")}
            </Link>
          ) : sessionPending ? null : (
            <>
              <Link
                className="small"
                href="/login"
                onClick={(event) => handleAuthClick("login", event)}
              >
                {t("login")}
              </Link>
              <Link
                className="small"
                href="/signup"
                onClick={(event) => handleAuthClick("signup", event)}
              >
                {t("signup")}
              </Link>
            </>
          )}
        </nav>
      </div>
    </>
  );
}
