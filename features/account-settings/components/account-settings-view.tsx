"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useSessionQuery } from "@/features/auth/hooks";
import { CoachesSection } from "@/features/rbac/components/coaches-section";
import { cn } from "@/lib/utils";
import { DataSection } from "./data-section";
import { PreferencesSection } from "./preferences-section";
import { ProfileSection } from "./profile-section";
import { SecuritySection } from "./security-section";
import { SessionsSection } from "./sessions-section";

const SECTIONS = [
  { id: "profile", Component: ProfileSection },
  { id: "coaches", Component: CoachesSection },
  { id: "preferences", Component: PreferencesSection },
  { id: "security", Component: SecuritySection },
  { id: "sessions", Component: SessionsSection },
  { id: "data", Component: DataSection },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

export function AccountSettingsView() {
  const t = useTranslations("Settings.account");
  const { data: user } = useSessionQuery();
  const showCoaches = user?.role === "user";
  const sections = SECTIONS.filter((section) => section.id !== "coaches" || showCoaches);
  const [activeId, setActiveId] = useState<SectionId>("profile");
  const active = sections.find((section) => section.id === activeId) ?? sections[0];
  const Active = active.Component;
  const activeIdResolved = sections.some((section) => section.id === activeId) ? activeId : active.id;
  const activeLabel = t(active.id);
  const activeDescription = t(`${active.id}Desc`);
  const isActive = activeIdResolved === active.id;

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14">
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          {t("eyebrow")}
        </p>
        <h1 className="display-title max-w-4xl">
          {t("titleBefore")}<span className="text-[var(--accent)]">{t("titleAccent")}</span>
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)] sm:text-base">{activeDescription}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(150px,200px)_minmax(0,1fr)]">
        <nav aria-label={t("navLabel")}>
          <ul className="grid gap-1 lg:sticky lg:top-24" role="list">
            {sections.map((section) => {
              const label = t(section.id);
              return (
                <li key={section.id}>
                  <button
                    type="button"
                    aria-current={isActive ? "true" : undefined}
                    onClick={() => setActiveId(section.id)}
                    className={cn(
                      "min-h-11 w-full border-s-2 px-3 py-2 text-start font-mono text-[11px] uppercase tracking-[0.08em] transition",
                      isActive
                        ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--accent)]"
                        : "border-[var(--line)] text-[var(--text-2)] hover:border-[var(--line-2)] hover:text-[var(--text)]",
                    )}
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div id={`account-panel-${active.id}`} role="region" className="grid min-w-0 content-start" aria-label={activeLabel}>
          <Active />
        </div>
      </div>
    </main>
  );
}
