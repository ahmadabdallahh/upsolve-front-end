"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { TextField } from "@/components/ui/text-field";
import { StepUpProvider, useAdminStepUp } from "@/features/rbac/step-up-provider";
import { AnalysesTab } from "./analyses-tab";
import { AuditTab } from "./audit-tab";
import { CoachLinksTab } from "./coach-links-tab";
import { UsersTab } from "./users-tab";

const TABS = [
  { id: "users", Component: UsersTab },
  { id: "coachLinks", Component: CoachLinksTab },
  { id: "analyses", Component: AnalysesTab },
  { id: "audit", Component: AuditTab },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function AdminConsole() {
  return (
    <StepUpProvider>
      <AdminConsoleInner />
    </StepUpProvider>
  );
}

function AdminConsoleInner() {
  const t = useTranslations("Admin");
  const { password, setPassword } = useAdminStepUp();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requested = searchParams?.get("tab") as TabId | null;
  const activeId: TabId = TABS.some((tab) => tab.id === requested) ? (requested as TabId) : "users";
  const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0];
  const Active = active.Component;

  const applyStepUp = useCallback(() => {
    if (!password) return;
    void queryClient.invalidateQueries();
  }, [password, queryClient]);

  function selectTab(id: TabId) {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    if (id === "users") params.delete("tab");
    else params.set("tab", id);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-10 sm:px-8 sm:py-14"
    >
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          {t("eyebrow")}
        </p>
        <h1 className="display-title max-w-4xl">
          {t("titleBefore")}
          <span className="text-[var(--accent)]">{t("titleAccent")}</span>
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)] sm:text-base">
          {t("description")}
        </p>
        <div className="max-w-md">
          <TextField
            id="admin-step-up-password"
            label={t("stepUpLabel")}
            type="password"
            dir="ltr"
            autoComplete="current-password"
            description={t("stepUpHint")}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onBlur={applyStepUp}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(170px,220px)_minmax(0,1fr)]">
        <nav aria-label={t("navLabel")}>
          <ul className="grid gap-1 lg:sticky lg:top-24" role="list">
            {TABS.map((tab) => (
              <li key={tab.id}>
                <button
                  type="button"
                  aria-current={activeId === tab.id ? "true" : undefined}
                  onClick={() => selectTab(tab.id)}
                  className={cn(
                    "min-h-11 w-full border-s-2 px-3 py-2 text-start font-mono text-label-strong uppercase tracking-[0.08em] transition",
                    activeId === tab.id
                      ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--accent)]"
                      : "border-[var(--line)] text-[var(--text-2)] hover:border-[var(--line-2)] hover:text-[var(--text)]",
                  )}
                >
                  {t(`tabs.${tab.id}`)}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <section aria-label={t(`tabs.${active.id}`)} className="grid min-w-0 content-start gap-6">
          <Active />
        </section>
      </div>
    </main>
  );
}
