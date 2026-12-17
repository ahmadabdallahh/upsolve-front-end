"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/utils";
import type { Preferences } from "@/lib/api/contracts";
import { usePreferencesQuery, useResetPreferencesMutation, useUpdatePreferencesMutation } from "../hooks";
import { preferencesFormSchema, type PreferencesFormValues } from "../schemas";
import { FormSection, SelectField, ToggleField } from "./fields";

const NOTIFICATIONS: { key: keyof Preferences["notifications"]; label: string; description: string }[] = [
  { key: "securityAlerts", label: "Security alerts", description: "Important sign-in and account changes." },
  { key: "analysisEmails", label: "Analysis emails", description: "Results when an analysis finishes or fails." },
  { key: "weeklySummary", label: "Weekly summary", description: "Saved for future weekly digests." },
  { key: "productUpdates", label: "Product updates", description: "Saved for future release news." },
  { key: "mentions", label: "Mentions", description: "Saved for future mention notifications." },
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
  const { data, isPending, isError, error, refetch, isFetching } = usePreferencesQuery();
  if (isPending) {
    return <div role="status" aria-label="Loading preferences"><Skeleton className="h-96 w-full" /></div>;
  }
  if (isError || !data) {
    return (
      <ErrorState
        title="Could not load preferences"
        description={error instanceof Error ? error.message : "Please try again."}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );
  }
  return <PreferencesForm saved={data.preferences} />;

}

function PreferencesForm({ saved }: { saved: Preferences }) {
  const [form, setForm] = useState<PreferencesFormValues>(saved);
  const [error, setError] = useState<string | null>(null);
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
      setError(parsed.error.issues[0]?.message ?? "Check your preferences.");
      return;
    }
    try {
      await update.mutateAsync(parsed.data);
      setForm(parsed.data);
      applyTheme(parsed.data.theme);
      toast.success("Preferences saved.");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not save preferences."));
    }
  }

  async function handleReset() {
    try {
      const result = await reset.mutateAsync();
      setForm(result.preferences);
      applyTheme(result.preferences.theme);
      toast.success("Preferences reset to defaults.");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not reset preferences."));
    }
  }

  return (
    <div className="grid gap-5">
      <FormSection title="Appearance & defaults" description="Saved to your account and applied on this device." action={
        <Button pending={update.isPending} pendingLabel="Saving" onClick={() => void handleSave()}>Save preferences</Button>
      }>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Theme" value={form.theme} onChange={(value) => setField("theme", value as Preferences["theme"])} options={[
            { value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" },
          ]} />
          <SelectField label="Language" value={form.language} onChange={(value) => setField("language", value as Preferences["language"])} options={[
            { value: "en", label: "English" }, { value: "ar", label: "العربية" },
          ]} />
          <TextField
            label="Timezone"
            list="account-timezones"
            value={form.timezone}
            onChange={(event) => setField("timezone", event.target.value)}
          />
          <datalist id="account-timezones">
            {["UTC", "Africa/Cairo", "America/New_York", "Asia/Dubai", "Asia/Kolkata", "Europe/London"].map((zone) => (
              <option key={zone} value={zone} />
            ))}
          </datalist>
          <SelectField label="Date format" value={form.dateFormat} onChange={(value) => setField("dateFormat", value as Preferences["dateFormat"])} options={[
            { value: "mdy", label: "MM/DD/YYYY" }, { value: "dmy", label: "DD/MM/YYYY" }, { value: "ymd", label: "YYYY-MM-DD" },
          ]} />
          <SelectField label="Landing page" value={form.defaultLandingPage} onChange={(value) => setField("defaultLandingPage", value as Preferences["defaultLandingPage"])} options={[
            { value: "dashboard", label: "Dashboard" }, { value: "settings", label: "Settings" },
          ]} />
          <SelectField label="Table density" value={form.tableDensity} onChange={(value) => setField("tableDensity", value as Preferences["tableDensity"])} options={[
            { value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" },
          ]} />
          <SelectField label="Default analysis status" value={form.defaultAnalysisStatus} onChange={(value) => setField("defaultAnalysisStatus", value as Preferences["defaultAnalysisStatus"])} options={[
            { value: "all", label: "All" }, { value: "completed", label: "Completed" }, { value: "failed", label: "Failed" }, { value: "cancelled", label: "Cancelled" },
          ]} />
        </div>
        {error ? <p role="alert" className="text-xs text-[var(--danger)]">{error}</p> : null}
      </FormSection>

      <FormSection title="Notifications" description="Analysis emails follow these settings; other digests are stored for future delivery." action={
        <Button variant="secondary" pending={reset.isPending} pendingLabel="Resetting" onClick={() => void handleReset()}>Reset to defaults</Button>
      }>
        <div className="grid gap-3 sm:grid-cols-2">
          {NOTIFICATIONS.map((item) => (
            <ToggleField key={item.key} label={item.label} description={item.description} checked={form.notifications[item.key]} onChange={(value) => setNotification(item.key, value)} />
          ))}
        </div>
      </FormSection>
    </div>
  );
}
