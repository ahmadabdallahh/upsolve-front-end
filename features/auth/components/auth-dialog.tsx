"use client";

import { X } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";
import { SignupForm } from "./signup-form";

export type AuthMode = "login" | "signup";

export function AuthDialog({
  initialMode,
  onClose,
}: {
  initialMode: AuthMode;
  onClose: () => void;
}) {
  const t = useTranslations("Auth.dialog");
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const focusTabRef = useRef<string | null>(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const backdrop = modalRef.current?.parentElement;
    const host = backdrop?.parentElement;
    const siblings = host ? Array.from(host.children).filter((child) => child !== backdrop) : [];
    const previousInert = siblings.map((element) => (element as HTMLElement).inert);
    siblings.forEach((element) => {
      (element as HTMLElement).inert = true;
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      siblings.forEach((element, index) => {
        (element as HTMLElement).inert = previousInert[index];
      });
      const previous = previousFocusRef.current;
      if (previous?.isConnected) previous.focus();
    };
  }, [onClose]);

  useEffect(() => {
    if (focusTabRef.current) {
      document.getElementById(focusTabRef.current)?.focus();
      focusTabRef.current = null;
      return;
    }
    const timer = window.setTimeout(() => {
      modalRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [mode]);

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusables = Array.from(
      modalRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    ).filter(
      (element) => !element.closest("[hidden]") && element.getAttribute("aria-hidden") !== "true",
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleTabsKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = mode === "login" ? "signup" : "login";
    focusTabRef.current = `auth-tab-${next}`;
    setMode(next);
  }

  const titleId = mode === "login" ? "auth-title-login" : "auth-title-signup";

  return (
    <div
      className="ups-auth-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="ups-auth-modal ups-auth-bar"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby="auth-note"
        onKeyDown={handleTabKeyDown}
      >
        <div className="ups-auth-core">
          <button
            type="button"
            className="ups-auth-close"
            onClick={onClose}
            aria-label={t("closeLabel")}
          >
            <X size={18} weight="light" aria-hidden />
          </button>
          <span className="ups-auth-brand">
            <Logo />
          </span>
          <div className="ups-auth-tabs" role="tablist" aria-label={t("tabsLabel")}>
            <button
              type="button"
              role="tab"
              id="auth-tab-login"
              aria-selected={mode === "login"}
              aria-controls="auth-panel"
              tabIndex={mode === "login" ? 0 : -1}
              className="ups-auth-tab"
              onClick={() => setMode("login")}
              onKeyDown={handleTabsKeyDown}
            >
              {t("loginTab")}
            </button>
            <button
              type="button"
              role="tab"
              id="auth-tab-signup"
              aria-selected={mode === "signup"}
              aria-controls="auth-panel"
              tabIndex={mode === "signup" ? 0 : -1}
              className="ups-auth-tab"
              onClick={() => setMode("signup")}
              onKeyDown={handleTabsKeyDown}
            >
              {t("signupTab")}
            </button>
          </div>
          <div
            id="auth-panel"
            role="tabpanel"
            aria-labelledby={mode === "login" ? "auth-tab-login" : "auth-tab-signup"}
            className="ups-auth-panel"
          >
            <h2 id={titleId}>{mode === "login" ? t("loginTitle") : t("signupTitle")}</h2>
            <p className="ups-auth-sub">{mode === "login" ? t("loginSub") : t("signupSub")}</p>
            {mode === "login" ? <LoginForm /> : <SignupForm />}
            <p className="ups-auth-switch">
              {mode === "login" ? (
                <>
                  {t("newHere")}{" "}
                  <button type="button" onClick={() => setMode("signup")}>
                    {t("createAccount")}
                  </button>
                </>
              ) : (
                <>
                  {t("alreadyHave")}{" "}
                  <button type="button" onClick={() => setMode("login")}>
                    {t("loginTab")}
                  </button>
                </>
              )}
            </p>
          </div>
          <p className="ups-auth-note" id="auth-note">
            {t("note")}
          </p>
        </div>
      </div>
    </div>
  );
}
