"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { List, SignOut, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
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
  const [menuState, setMenuState] = useState({ pathname, open: false });
  const menuOpen = menuState.open && menuState.pathname === pathname;
  function setMenuOpen(open: boolean) {
    setMenuState({ pathname, open });
  }

  const links = user
    ? NAV_ITEMS.filter((item) => !("role" in item) || item.role === user.role)
    : [];

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuState({ pathname, open: false });
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, pathname]);

  async function handleLogout() {
    setMenuOpen(false);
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
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:px-8">
        <Logo className="shrink-0" />
        {user ? (
          <nav
            aria-label={t("primaryNav")}
            className="ms-4 hidden min-w-0 flex-1 items-center gap-1 xl:flex"
          >
            {links.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-control items-center whitespace-nowrap px-2 font-mono text-label font-medium uppercase tracking-label transition hover:text-[var(--accent)]",
                    active
                      ? "text-[var(--accent)] underline underline-offset-4"
                      : "text-[var(--text-2)]",
                  )}
                >
                  {t(item.key)}
                </Link>
              );
            })}
          </nav>
        ) : null}
        <div className="ms-auto flex shrink-0 items-center gap-2 sm:gap-3">
          {!isPending && user ? (
            <>
              <span className="hidden max-w-40 truncate font-mono text-label uppercase tracking-[0.08em] text-[var(--text-2)] sm:inline">
                {user.username}
              </span>
              <div className="hidden xl:block">
                <Button
                  variant="secondary"
                  className="min-h-control px-3 text-label"
                  aria-label={t("logout")}
                  onClick={handleLogout}
                  pending={logoutMutation.isPending}
                  pendingLabel={t("signingOut")}
                >
                  <span>{t("logout")}</span>
                </Button>
              </div>
            </>
          ) : null}
          <LanguageToggle />
          <ThemeToggle />
          {user ? (
            <button
              type="button"
              className="inline-flex size-[46px] min-h-control min-w-control items-center justify-center border border-[var(--line-2)] bg-[var(--surface)] text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] xl:hidden"
              aria-label={menuOpen ? t("closeMenu") : t("openMenu")}
              aria-expanded={menuOpen}
              aria-controls="app-mobile-menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? (
                <X size={18} weight="light" aria-hidden />
              ) : (
                <List size={18} weight="light" aria-hidden />
              )}
            </button>
          ) : null}
        </div>
      </div>
      {user && menuOpen ? (
        <div
          id="app-mobile-menu"
          className="border-t border-[var(--line-2)] bg-[var(--bg)] px-3 py-3 sm:px-8 xl:hidden"
        >
          <nav aria-label={t("mobilePrimaryNav")} className="grid gap-1">
            {links.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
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
            })}
          </nav>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-3">
            <span className="min-w-0 truncate font-mono text-label uppercase tracking-[0.08em] text-[var(--text-2)]">
              {user.username}
            </span>
            <Button
              variant="secondary"
              compact
              aria-label={t("logout")}
              onClick={handleLogout}
              pending={logoutMutation.isPending}
              pendingLabel={t("signingOut")}
            >
              <SignOut size={16} weight="light" aria-hidden className="rtl:-scale-x-100" />
              <span>{t("logout")}</span>
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
