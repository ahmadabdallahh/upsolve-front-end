"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AccountSettingsView } from "@/features/account-settings/components/account-settings-view";
import { SettingsView } from "@/features/ai/components/settings-view";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "account", key: "account" },
  { id: "ai", key: "ai" },
] as const;

export type SettingsTab = (typeof TABS)[number]["id"];

export function SettingsScreen({ initialTab = "account" }: { initialTab?: SettingsTab }) {
  const t = useTranslations("Settings.tabs");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams?.get("tab");
  const tab: SettingsTab =
    tabParam === "ai" ? "ai" : searchParams?.has("tab") ? "account" : initialTab;
  const search = searchParams?.toString() ?? "";

  useEffect(() => {
    if (!tabParam || tabParam === "ai" || tabParam === "account") return;
    const params = new URLSearchParams(search);
    params.delete("tab");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, router, search, tabParam]);

  function selectTab(next: SettingsTab) {
    router.replace(next === "ai" ? `${pathname}?tab=ai` : pathname, { scroll: false });
  }

  return (
    <>
      <nav aria-label={t("navLabel")} className="border-b border-[var(--line-2)] bg-[var(--bg)]">
        <ul className="mx-auto flex w-full max-w-6xl gap-1 px-5 sm:px-8" role="list">
          {TABS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={tab === item.id ? "true" : undefined}
                onClick={() => selectTab(item.id)}
                className={cn(
                  "min-h-11 border-b-2 px-3 py-3 font-mono text-label-strong uppercase tracking-[0.08em] transition",
                  tab === item.id
                    ? "border-[var(--accent)] text-[var(--accent)]"
                    : "border-transparent text-[var(--text-2)] hover:text-[var(--text)]",
                )}
              >
                {t(item.key)}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      {tab === "account" ? <AccountSettingsView /> : <SettingsView />}
    </>
  );
}
