"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { useValidationMessage } from "@/components/use-validation-message";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { currentLanguage, LANGUAGE_CHANGE_EVENT, subscribeLanguage } from "@/lib/language";
import { applyPreferences } from "@/lib/preferences";
import type { Preferences } from "@/lib/api/contracts";
import {
  usePreferencesQuery,
  useResetPreferencesMutation,
  useUpdatePreferencesMutation,
} from "../hooks";
import { preferencesFormSchema, type PreferencesFormValues } from "../schemas";
import { FormSection, SelectField, ToggleField } from "./fields";

const NOTIFICATION_KEYS: (keyof Preferences["notifications"])[] = [
  "securityAlerts",
  "analysisEmails",
  "weeklySummary",
];

const FALLBACK_TIMEZONES = [
  "UTC",
  "Africa/Cairo",
  "America/New_York",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Europe/London",
];

function timezoneOptions(current: string) {
  let zones: string[] = FALLBACK_TIMEZONES;
  try {
    if (typeof Intl.supportedValuesOf === "function") zones = Intl.supportedValuesOf("timeZone");
  } catch {
    zones = FALLBACK_TIMEZONES;
  }
  const browserZone = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return undefined;
    }
  })();
  return Array.from(
    new Set([current, "UTC", browserZone, ...zones].filter(Boolean) as string[]),
  ).map((zone) => ({
    value: zone,
    label: zone,
  }));
}

export function PreferencesSection() {
  const t = useTranslations("Settings.preferences");
  const tCommon = useTranslations("Common");
  const { data, isPending, isError, error, refetch, isFetching } = usePreferencesQuery();
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);
  if (isPending || (isError && sessionExpired)) {
    return (
      <div role="status" aria-label={t("loading")}>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <ErrorState
        title={t("loadError")}
        description={errorMessage(error, tCommon("pleaseTryAgain"))}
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const update = useUpdatePreferencesMutation();
  const reset = useResetPreferencesMutation();
  const zones = useMemo(() => timezoneOptions(form.timezone), [form.timezone]);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const formRef = useRef(form);
  const savedRef = useRef(saved);

  useEffect(() => {
    formRef.current = form;
  }, [form]);

  useEffect(() => {
    savedRef.current = saved;
    queueMicrotask(() => setForm(saved));
  }, [saved]);

  useEffect(
    () =>
      subscribeLanguage(() => {
        setForm((current) => ({ ...current, language: currentLanguage() }));
      }),
    [],
  );

  useEffect(
    () => () => {
      if (JSON.stringify(formRef.current) === JSON.stringify(savedRef.current)) return;
      const previous = savedRef.current;
      const root = document.documentElement;
      const resolved =
        previous.theme === "system"
          ? window.matchMedia?.("(prefers-color-scheme: light)").matches
            ? "light"
            : "dark"
          : previous.theme;
      root.dataset.theme = resolved;
      root.lang = previous.language;
      root.dir = previous.language === "ar" ? "rtl" : "ltr";
      window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
    },
    [],
  );

  function setField<K extends keyof PreferencesFormValues>(
    key: K,
    value: PreferencesFormValues[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
  }

  function previewTheme(theme: Preferences["theme"]) {
    setField("theme", theme);
    const resolved =
      theme === "system"
        ? window.matchMedia?.("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : theme;
    document.documentElement.dataset.theme = resolved;
  }

  function previewLanguage(language: Preferences["language"]) {
    setField("language", language);
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === "ar" ? "rtl" : "ltr";
    window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
  }

  function setNotification(key: keyof Preferences["notifications"], value: boolean) {
    setForm((current) => ({
      ...current,
      notifications: { ...current.notifications, [key]: value },
    }));
  }

  async function handleSave() {
    setError(null);
    const parsed = preferencesFormSchema.safeParse(form);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errors[key]) errors[key] = translate(issue.message) ?? issue.message;
      }
      setFieldErrors(errors);
      setError(translate(parsed.error.issues[0]?.message) ?? t("checkFields"));
      const first = Object.keys(errors)[0];
      if (first) document.getElementById(`pref-${first}`)?.focus();
      return;
    }
    setFieldErrors({});
    try {
      await update.mutateAsync(parsed.data);
      setForm(parsed.data);
      applyPreferences(parsed.data);
      router.refresh();
      toast.success(t("saved"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("saveError")));
    }
  }

  async function handleReset() {
    setConfirmReset(false);
    const previous = saved;
    try {
      const result = await reset.mutateAsync();
      setForm(result.preferences);
      applyPreferences(result.preferences);
      router.refresh();
      toast.success(t("resetSuccess"), {
        action: {
          label: t("undo"),
          onClick: () => void handleUndoReset(previous),
        },
      });
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("resetError")));
    }
  }

  async function handleUndoReset(previous: PreferencesFormValues) {
    try {
      const result = await update.mutateAsync(previous);
      setForm(result.preferences);
      applyPreferences(result.preferences);
      router.refresh();
      toast.success(t("undoSuccess"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("saveError")));
    }
  }

  return (
    <div className="grid gap-5">
      <FormSection
        title={t("appearanceTitle")}
        description={t("appearanceDescription")}
        action={
          <Button
            pending={update.isPending}
            pendingLabel={t("saving")}
            onClick={() => void handleSave()}
          >
            {t("save")}
          </Button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id="pref-theme"
            label={t("theme")}
            value={form.theme}
            onChange={(value) => previewTheme(value as Preferences["theme"])}
            options={[
              { value: "system", label: t("system") },
              { value: "light", label: t("light") },
              { value: "dark", label: t("dark") },
            ]}
          />
          <SelectField
            id="pref-language"
            label={t("language")}
            value={form.language}
            onChange={(value) => previewLanguage(value as Preferences["language"])}
            options={[
              { value: "en", label: t("english") },
              { value: "ar", label: t("arabic") },
            ]}
          />
          <SelectField
            id="pref-timezone"
            label={t("timezone")}
            value={form.timezone}
            onChange={(value) => setField("timezone", value)}
            options={zones}
            error={fieldErrors.timezone || undefined}
          />
          <SelectField
            id="pref-dateFormat"
            label={t("dateFormat")}
            value={form.dateFormat}
            onChange={(value) => setField("dateFormat", value as Preferences["dateFormat"])}
            options={[
              { value: "mdy", label: "MM/DD/YYYY" },
              { value: "dmy", label: "DD/MM/YYYY" },
              { value: "ymd", label: "YYYY-MM-DD" },
            ]}
          />
          <SelectField
            id="pref-defaultLandingPage"
            label={t("landingPage")}
            value={form.defaultLandingPage}
            onChange={(value) =>
              setField("defaultLandingPage", value as Preferences["defaultLandingPage"])
            }
            options={[
              { value: "dashboard", label: t("dashboard") },
              { value: "settings", label: t("settings") },
            ]}
          />
          <SelectField
            id="pref-tableDensity"
            label={t("tableDensity")}
            value={form.tableDensity}
            onChange={(value) => setField("tableDensity", value as Preferences["tableDensity"])}
            options={[
              { value: "comfortable", label: t("comfortable") },
              { value: "compact", label: t("compact") },
            ]}
          />
          <SelectField
            id="pref-defaultAnalysisStatus"
            label={t("defaultStatus")}
            value={form.defaultAnalysisStatus}
            onChange={(value) =>
              setField("defaultAnalysisStatus", value as Preferences["defaultAnalysisStatus"])
            }
            options={[
              { value: "all", label: t("all") },
              { value: "completed", label: t("completed") },
              { value: "failed", label: t("failed") },
              { value: "cancelled", label: t("cancelled") },
            ]}
          />
        </div>
        {error ? (
          <p role="alert" className="text-xs text-[var(--danger)]">
            {translate(error)}
          </p>
        ) : null}
      </FormSection>

      <FormSection
        title={t("notificationsTitle")}
        description={t("notificationsDescription")}
        action={
          <div className="flex items-center gap-3">
            {dirty ? (
              <span className="font-mono text-label uppercase tracking-label text-[var(--warn)]">
                {t("unsavedChanges")}
              </span>
            ) : null}
            <Button
              pending={update.isPending}
              pendingLabel={t("saving")}
              onClick={() => void handleSave()}
            >
              {t("save")}
            </Button>
          </div>
        }
      >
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

      <FormSection title={t("resetTitle")} description={t("resetDescription")}>
        {confirmReset ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="danger"
              compact
              pending={reset.isPending}
              pendingLabel={t("resetting")}
              onClick={() => void handleReset()}
            >
              {t("confirmReset")}
            </Button>
            <Button variant="ghost" compact onClick={() => setConfirmReset(false)}>
              {t("cancel")}
            </Button>
          </div>
        ) : (
          <div>
            <Button variant="secondary" compact onClick={() => setConfirmReset(true)}>
              {t("resetDefaults")}
            </Button>
          </div>
        )}
      </FormSection>
    </div>
  );
}
