"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { useSessionQuery } from "@/features/auth/hooks";
import type { AiSettings } from "@/lib/api/contracts";

const STORAGE_PREFIX = "upsolve:byok-toast:";

export function ByokPrompt({ aiSettings }: { aiSettings: AiSettings | undefined }) {
  const t = useTranslations("Ai.byokPrompt");
  const router = useRouter();
  const { data: user } = useSessionQuery();
  const userId = user?.id;
  const needsKey = aiSettings !== undefined && aiSettings.credentials.length === 0;

  useEffect(() => {
    if (!userId || !needsKey) return;
    const key = `${STORAGE_PREFIX}${userId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Storage can be blocked; the effect still runs once per mount.
    }
    toast(t("message"), {
      action: {
        label: t("action"),
        onClick: () => router.push("/settings?tab=ai"),
      },
      duration: 10000,
    });
  }, [needsKey, router, t, userId]);

  return null;
}
