"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { SignOut } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn, errorMessage } from "@/lib/utils";
import { useLogoutMutation, useSessionQuery } from "../hooks";

const NAV_ITEMS = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/compare", key: "compare" },
  { href: "/contests", key: "contests" },
  { href: "/training", key: "training" },
  { href: "/admin", key: "admin", role: "admin" },
  { href: "/coach", key: "coach", role: "coach" },
  { href: "/settings", key: "settings" },
] as const;

export function AppHeader() {
  const t = useTranslations("AppHeader");
  const router = useRouter();
  const pathname = usePathname();
  const { data: user, isPending } = useSessionQuery();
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
        {user ? (
          <nav
            aria-label={t("primaryNav")}
            className="nav-scroll order-3 flex w-full min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap border-t border-[var(--line)] pt-1 sm:order-none sm:ms-4 sm:w-auto sm:flex-1 sm:border-0 sm:pt-0"
          >
            {NAV_ITEMS.filter((item) => !("role" in item) || item.role === user.role).map(
              (item) => {
                const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-control items-center px-2 font-mono text-label font-medium uppercase tracking-label transition hover:text-[var(--accent)]",
                      active
                        ? "text-[var(--accent)] underline underline-offset-4"
                        : "text-[var(--text-2)]",
                    )}
                  >
                    {t(item.key)}
                  </Link>
                );
              },
            )}
          </nav>
        ) : null}
        <div className="ms-auto flex shrink-0 items-center gap-2 sm:gap-3">
          {!isPending && user ? (
            <>
              <span className="hidden min-w-0 flex-col leading-tight sm:flex">
                <span className="truncate font-mono text-label uppercase tracking-[0.08em] text-[var(--text-2)]">
                  {user.username}
                </span>
                <span className="truncate font-mono text-label normal-case tracking-normal text-[var(--muted)]">
                  {user.email}
                </span>
              </span>
              <Button
                variant="secondary"
                className="min-h-control px-2 text-label sm:px-3"
                aria-label={t("logout")}
                onClick={handleLogout}
                pending={logoutMutation.isPending}
                pendingLabel={t("signingOut")}
              >
                <SignOut
                  size={16}
                  weight="light"
                  aria-hidden
                  className="rtl:-scale-x-100 sm:hidden"
                />
                <span className="hidden sm:inline">{t("logout")}</span>
              </Button>
            </>
          ) : null}
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
