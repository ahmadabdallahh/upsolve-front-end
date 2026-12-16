"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/utils";
import { useLogoutMutation, useSessionQuery } from "../hooks";

export function AppHeader() {
  const router = useRouter();
  const { data: user } = useSessionQuery();
  const logoutMutation = useLogoutMutation();

  async function handleLogout() {
    try {
      await logoutMutation.mutateAsync();
      toast.success("Logged out.");
      router.push("/");
    } catch (error) {
      toast.error(errorMessage(error, "Could not log out. Try again."));
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line-2)] bg-[var(--bg)]">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-5 sm:px-8">
        <Logo />
        <nav aria-label="Primary" className="ml-4 flex items-center gap-4">
          <Link
            href="/dashboard"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
          >
            Dashboard
          </Link>
          <Link
            href="/settings"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-2)] transition hover:text-[var(--accent)]"
          >
            Settings
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-2)] sm:inline" title={user.email}>
              {user.username}
            </span>
          ) : null}
          <Button
            variant="secondary"
            className="min-h-11 px-3 text-[11px]"
            onClick={handleLogout}
            pending={logoutMutation.isPending}
            pendingLabel="Signing out"
          >
            Log out
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
