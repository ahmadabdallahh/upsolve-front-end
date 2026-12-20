"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: user } = useSessionQuery();
  const showCoaches = user?.role === "user";
  const sections = SECTIONS.filter((section) => section.id !== "coaches" || showCoaches);
  const requested = searchParams?.get("section") as SectionId | null;
  const activeId: SectionId = sections.some((section) => section.id === requested)
    ? (requested as SectionId)
    : "profile";
  const active = sections.find((section) => section.id === activeId) ?? sections[0];
  const activeDescription = t(`${active.id}Desc`);

  useEffect(() => {
    if (!requested || !user || requested === activeId) return;
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.set("section", activeId);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [activeId, pathname, requested, router, searchParams, user]);

  function selectSection(id: SectionId) {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.set("section", id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14"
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
          {activeDescription}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(150px,200px)_minmax(0,1fr)]">
        <nav aria-label={t("navLabel")} className="min-w-0">
          <ul
            className="flex gap-1 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:grid lg:overflow-visible"
            role="list"
          >
            {sections.map((section) => {
              const label = t(section.id);
              const itemActive = section.id === activeId;
              return (
                <li key={section.id} className="shrink-0">
                  <button
                    type="button"
                    aria-current={itemActive ? "true" : undefined}
                    onClick={() => selectSection(section.id)}
                    className={cn(
                      "min-h-control w-full whitespace-nowrap border-s-2 px-3 py-2 text-start font-mono text-label uppercase tracking-[0.08em] transition",
                      itemActive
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

        <div className="grid min-w-0 content-start">
          {sections.map((section) => {
            const Section = section.Component;
            const isActive = section.id === activeId;
            return (
              <div
                key={section.id}
                id={`account-panel-${section.id}`}
                role="region"
                hidden={!isActive}
                aria-label={t(section.id)}
                className="grid min-w-0 content-start"
              >
                <Section />
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
