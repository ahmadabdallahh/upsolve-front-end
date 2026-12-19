"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { applyLanguage } from "@/lib/language";
import type { Preferences } from "@/lib/api/contracts";
import { usePreferencesQuery, useResetPreferencesMutation, useUpdatePreferencesMutation } from "../hooks";
import { preferencesFormSchema, type PreferencesFormValues } from "../schemas";
import { FormSection, SelectField, ToggleField } from "./fields";

const NOTIFICATION_KEYS: (keyof Preferences["notifications"])[] = [
  "securityAlerts",
  "analysisEmails",
  "weeklySummary",
  "productUpdates",
  "mentions",
];

function applyTheme(theme: Preferences["theme"]) {
  const root = document.documentElement;
  const resolved = theme === "system"
    ? (window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark")
    : theme;
  root.dataset.theme = resolved;
  try {
    if (theme === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", theme);
  } catch {
    // Theme still applies when storage is unavailable.
  }
}

export function PreferencesSection() {
  const t = useTranslations("Settings.preferences");
  const tCommon = useTranslations("Common");
  const { data, isPending, isError, error, refetch, isFetching } = usePreferencesQuery();
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);
  if (isPending || (isError && sessionExpired)) {
    return <div role="status" aria-label={t("loading")}><Skeleton className="h-96 w-full" /></div>;
  }
  if (isError || !data) {
    return (
      <ErrorState
        title={t("loadError")}
        description={error instanceof Error ? error.message : tCommon("pleaseTryAgain")}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );
  }
  return <PreferencesForm saved={data.preferences} />;

}

function PreferencesForm({ saved }: { saved: Preferences }) {
  const t = useTranslations("Settings.preferences");
  const router = useRouter();
  const translate = useValidationMessage();
  const [form, setForm] = useState<PreferencesFormValues>(saved);
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const update = useUpdatePreferencesMutation();
  const reset = useResetPreferencesMutation();

  function setField<K extends keyof PreferencesFormValues>(key: K, value: PreferencesFormValues[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setNotification(key: keyof Preferences["notifications"], value: boolean) {
    setForm((current) => ({ ...current, notifications: { ...current.notifications, [key]: value } }));
  }

  async function handleSave() {
    setError(null);
    const parsed = preferencesFormSchema.safeParse(form);
    if (!parsed.success) {
      setError(translate(parsed.error.issues[0]?.message) ?? t("checkFields"));
      return;
    }
    try {
      await update.mutateAsync(parsed.data);
      setForm(parsed.data);
      applyTheme(parsed.data.theme);
      applyLanguage(parsed.data.language);
      router.refresh();
      toast.success(t("saved"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("saveError")));
    }
  }

  async function handleReset() {
    try {
      const result = await reset.mutateAsync();
      setForm(result.preferences);
      applyTheme(result.preferences.theme);
      applyLanguage(result.preferences.language);
      router.refresh();
      toast.success(t("resetSuccess"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("resetError")));
    }
  }

  return (
    <div className="grid gap-5">
      <FormSection title={t("appearanceTitle")} description={t("appearanceDescription")} action={
        <Button pending={update.isPending} pendingLabel={t("saving")} onClick={() => void handleSave()}>{t("save")}</Button>
      }>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label={t("theme")} value={form.theme} onChange={(value) => setField("theme", value as Preferences["theme"])} options={[
            { value: "system", label: t("system") }, { value: "light", label: t("light") }, { value: "dark", label: t("dark") },
          ]} />
          <SelectField label={t("language")} value={form.language} onChange={(value) => setField("language", value as Preferences["language"])} options={[
            { value: "en", label: t("english") }, { value: "ar", label: t("arabic") },
          ]} />
          <TextField
            label={t("timezone")}
            list="account-timezones"
            dir="ltr"
            value={form.timezone}
            onChange={(event) => setField("timezone", event.target.value)}
          />
          <datalist id="account-timezones">
            {["UTC", "Africa/Cairo", "America/New_York", "Asia/Dubai", "Asia/Kolkata", "Europe/London"].map((zone) => (
              <option key={zone} value={zone} />
            ))}
          </datalist>
          <SelectField label={t("dateFormat")} value={form.dateFormat} onChange={(value) => setField("dateFormat", value as Preferences["dateFormat"])} options={[
            { value: "mdy", label: "MM/DD/YYYY" }, { value: "dmy", label: "DD/MM/YYYY" }, { value: "ymd", label: "YYYY-MM-DD" },
          ]} />
          <SelectField label={t("landingPage")} value={form.defaultLandingPage} onChange={(value) => setField("defaultLandingPage", value as Preferences["defaultLandingPage"])} options={[
            { value: "dashboard", label: t("dashboard") }, { value: "settings", label: t("settings") },
          ]} />
          <SelectField label={t("tableDensity")} value={form.tableDensity} onChange={(value) => setField("tableDensity", value as Preferences["tableDensity"])} options={[
            { value: "comfortable", label: t("comfortable") }, { value: "compact", label: t("compact") },
          ]} />
          <SelectField label={t("defaultStatus")} value={form.defaultAnalysisStatus} onChange={(value) => setField("defaultAnalysisStatus", value as Preferences["defaultAnalysisStatus"])} options={[
            { value: "all", label: t("all") }, { value: "completed", label: t("completed") }, { value: "failed", label: t("failed") }, { value: "cancelled", label: t("cancelled") },
          ]} />
        </div>
        {error ? <p role="alert" className="text-xs text-[var(--danger)]">{translate(error)}</p> : null}
      </FormSection>

      <FormSection title={t("notificationsTitle")} description={t("notificationsDescription")} action={
        <Button variant="secondary" pending={reset.isPending} pendingLabel={t("resetting")} onClick={() => void handleReset()}>{t("resetDefaults")}</Button>
      }>
        <div className="grid gap-3 sm:grid-cols-2">
          {NOTIFICATION_KEYS.map((key) => (
            <ToggleField
              key={key}
              label={t(key)}
              description={t(`${key}Desc`)}
              checked={form.notifications[key]}
              onChange={(value) => setNotification(key, value)}
            />
          ))}
        </div>
      </FormSection>
    </div>
  );
}
