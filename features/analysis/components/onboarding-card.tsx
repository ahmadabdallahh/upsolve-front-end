"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useSessionQuery } from "@/features/auth/hooks";
import { useUpdateProfileMutation } from "@/features/account-settings/hooks";
import { hasCompletedOnboarding, saveOnboardingGoals, skipOnboarding } from "@/lib/onboarding";
import { codeforcesHandleSchema } from "../schemas";

export function OnboardingCard() {
  const t = useTranslations("Analysis.onboarding");
  const { data: user } = useSessionQuery();
  const update = useUpdateProfileMutation();
  const [dismissed, setDismissed] = useState(false);
  const [handle, setHandle] = useState(user?.codeforcesHandle ?? "");
  const [currentRating, setCurrentRating] = useState("");
  const [targetRating, setTargetRating] = useState("");
  const [weeklyBudget, setWeeklyBudget] = useState("5");

  if (!user || dismissed || hasCompletedOnboarding(user.id)) return null;

  async function save() {
    const parsed = codeforcesHandleSchema.safeParse(handle);
    if (handle.trim() && !parsed.success) {
      toast.error(t("invalidHandle"));
      return;
    }
    try {
      if (
        parsed.success &&
        parsed.data.toLowerCase() !== (user?.codeforcesHandle ?? "").toLowerCase()
      ) {
        await update.mutateAsync({ codeforcesHandle: parsed.data });
      }
      saveOnboardingGoals(user?.id, {
        currentRating: currentRating.trim(),
        targetRating: targetRating.trim(),
        weeklyBudget: weeklyBudget.trim(),
      });
      setDismissed(true);
      toast.success(t("saved"));
    } catch {
      toast.error(t("saveError"));
    }
  }

  return (
    <section
      className="grid gap-4 border border-[var(--line-2)] bg-[var(--surface-2)] p-4 sm:p-5"
      aria-labelledby="onboarding-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="eyebrow">{t("eyebrow")}</p>
          <h2 id="onboarding-title" className="text-lg font-extrabold uppercase tracking-[-0.02em]">
            {t("title")}
          </h2>
        </div>
        <Button
          compact
          variant="ghost"
          onClick={() => {
            skipOnboarding(user.id);
            setDismissed(true);
          }}
        >
          {t("skip")}
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TextField
          label={t("handle")}
          value={handle}
          onChange={(event) => setHandle(event.target.value)}
          dir="ltr"
          maxLength={24}
        />
        <TextField
          label={t("currentRating")}
          value={currentRating}
          onChange={(event) => setCurrentRating(event.target.value)}
          inputMode="numeric"
        />
        <TextField
          label={t("targetRating")}
          value={targetRating}
          onChange={(event) => setTargetRating(event.target.value)}
          inputMode="numeric"
        />
        <TextField
          label={t("weeklyBudget")}
          value={weeklyBudget}
          onChange={(event) => setWeeklyBudget(event.target.value)}
          inputMode="numeric"
        />
      </div>
      <p className="text-xs leading-5 text-[var(--muted)]">{t("localOnlyNote")}</p>
      <div>
        <Button compact pending={update.isPending} onClick={() => void save()}>
          {t("save")}
        </Button>
      </div>
    </section>
  );
}
