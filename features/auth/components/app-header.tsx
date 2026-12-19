"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { SignOut } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/utils";
import { roleLabelKey } from "@/features/rbac/helpers";
import { useLogoutMutation, useSessionQuery } from "../hooks";

export function AppHeader() {
  const t = useTranslations("AppHeader");
  const tRbac = useTranslations("Rbac");
  const router = useRouter();
  const { data: user } = useSessionQuery();
  const logoutMutation = useLogoutMutation();

  async function handleLogout() {
    try {
      await logoutMutation.mutateAsync();
      toast.success(t("loggedOut"));
      router.push("/");
    } catch (error) {
      toast.error(errorMessage(error, t("logoutError")));
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line-2)] bg-[var(--bg)]">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-2 gap-y-2 px-3 py-2 sm:h-16 sm:flex-nowrap sm:gap-4 sm:px-8 sm:py-0">
        <Logo className="shrink-0" />
        <nav
          aria-label={t("primaryNav")}
          className="order-3 flex w-full min-w-0 items-center gap-3 overflow-x-auto whitespace-nowrap border-t border-[var(--line)] pt-2 sm:order-none sm:ms-4 sm:w-auto sm:flex-1 sm:border-0 sm:pt-0 sm:gap-4"
        >
          <Link
            href="/dashboard"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
          >
            {t("dashboard")}
          </Link>
          <Link
            href="/compare"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
          >
            {t("compare")}
          </Link>
          <Link
            href="/contests"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
          >
            {t("contests")}
          </Link>
          <Link
            href="/training"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
          >
            {t("training")}
          </Link>
          {user?.role === "admin" ? (
            <Link
              href="/admin"
              className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
            >
              {t("admin")}
            </Link>
          ) : null}
          {user?.role === "coach" ? (
            <Link
              href="/coach"
              className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
            >
              {t("coach")}
            </Link>
          ) : null}
          <Link
            href="/settings"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
          >
            {t("settings")}
          </Link>
        </nav>
        <div className="ms-auto flex shrink-0 items-center gap-2 sm:gap-3">
          {user ? (
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-2)] sm:inline" title={user.email}>
              {user.username}
            </span>
          ) : null}
          {user?.role ? (
            <span className="hidden border border-[var(--line-2)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent)] md:inline">
              {tRbac(roleLabelKey(user.role))}
            </span>
          ) : null}
          <Button
            variant="secondary"
            className="min-h-11 px-2 text-[11px] sm:px-3"
            aria-label={t("logout")}
            onClick={handleLogout}
            pending={logoutMutation.isPending}
            pendingLabel={t("signingOut")}
          >
            <SignOut size={16} weight="light" aria-hidden className="sm:hidden" />
            <span className="hidden sm:inline">{t("logout")}</span>
          </Button>
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
