"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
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
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-5 sm:px-8">
        <Logo />
        <nav aria-label={t("primaryNav")} className="ms-4 flex items-center gap-4">
          <Link
            href="/dashboard"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
          >
            {t("dashboard")}
          </Link>
          <Link
            href="/contests"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
          >
            {t("contests")}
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
        <div className="ms-auto flex items-center gap-3">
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
            className="min-h-11 px-3 text-[11px]"
            onClick={handleLogout}
            pending={logoutMutation.isPending}
            pendingLabel={t("signingOut")}
          >
            {t("logout")}
          </Button>
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
