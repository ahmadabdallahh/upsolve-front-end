"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { DataSection } from "./data-section";
import { PreferencesSection } from "./preferences-section";
import { ProfileSection } from "./profile-section";
import { SecuritySection } from "./security-section";
import { SessionsSection } from "./sessions-section";

const SECTIONS = [
  { id: "profile", label: "Profile", description: "Your username, public details, links, and avatar.", Component: ProfileSection },
  { id: "preferences", label: "Preferences", description: "Appearance, app defaults, and email notification toggles.", Component: PreferencesSection },
  { id: "security", label: "Security", description: "Password, email address, and linked sign-in methods.", Component: SecuritySection },
  { id: "sessions", label: "Sessions & activity", description: "Devices signed in to your account and recent security events.", Component: SessionsSection },
  { id: "data", label: "Data & account", description: "Export your data, deactivate, or reactivate an account.", Component: DataSection },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

export function AccountSettingsView() {
  const [activeId, setActiveId] = useState<SectionId>("profile");
  const active = SECTIONS.find((section) => section.id === activeId) ?? SECTIONS[0];
  const Active = active.Component;

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-14">
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          Account & security
        </p>
        <h1 className="display-title max-w-4xl">
          Your account, <span className="text-[var(--accent)]">your rules.</span>
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)] sm:text-base">{active.description}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(150px,200px)_minmax(0,1fr)]">
        <nav aria-label="Account settings sections">
          <ul className="grid gap-1 lg:sticky lg:top-24" role="list">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <button
                  type="button"
                  aria-current={activeId === section.id ? "true" : undefined}
                  onClick={() => setActiveId(section.id)}
                  className={cn(
                    "min-h-11 w-full border-l-2 px-3 py-2 text-left font-mono text-[11px] uppercase tracking-[0.08em] transition",
                    activeId === section.id
                      ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--accent)]"
                      : "border-[var(--line)] text-[var(--text-2)] hover:border-[var(--line-2)] hover:text-[var(--text)]",
                  )}
                >
                  {section.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div id={`account-panel-${active.id}`} role="region" className="grid min-w-0 content-start" aria-label={active.label}>
          <Active />
        </div>
      </div>
    </main>
  );
}
