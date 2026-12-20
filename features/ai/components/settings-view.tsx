"use client";

import { useTranslations } from "next-intl";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LegalLinks } from "@/components/legal-links";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { TextField } from "@/components/ui/text-field";
import type {
  AiCatalogProvider,
  AiCredential,
  AiModelCapability,
  AiProviderId,
  AiSettings,
} from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import {
  CAPABILITY_KEYS,
  credentialModels,
  filterModels,
  modelOptionLabel,
  providerCatalog,
} from "../helpers";
import { useAiSettingsQuery, useDeleteAiKeyMutation, useSetAiPreferenceMutation } from "../hooks";
import { ProviderKeyForm } from "./provider-key-form";
import { AiQuotaNotice } from "./quota-notice";

export function SettingsView() {
  const t = useTranslations("Ai.settings");
  const tCommon = useTranslations("Common");
  const { data, isPending, isError, error, refetch, isFetching } = useAiSettingsQuery();
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);

  if (isPending || sessionExpired) return <PageSkeleton label={t("loading")} />;
  if (isError) {
    return (
      <main id="main-content" className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
        <ErrorState
          title={t("loadError")}
          description={errorMessage(error, tCommon("pleaseTryAgain"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      </main>
    );
  }

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-10 sm:px-8 sm:py-14"
    >
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          {t("eyebrow")}
        </p>
        <h1 className="display-title max-w-4xl">
          {t("titleBefore")}
          <span className="text-[var(--accent)]">{t("titleAccent")}</span>
          {t("titleAfter")}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)] sm:text-base">
          {t("description")}
        </p>
      </header>

      <section aria-labelledby="quota-heading" className="grid gap-4">
        <div className="grid gap-2">
          <p className="eyebrow">{t("quotaEyebrow")}</p>
          <h2
            id="quota-heading"
            className="text-xl font-extrabold uppercase tracking-[-0.02em] sm:text-2xl"
          >
            {t("quotaTitle")}
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)]">
            {t("quotaDescription")}
          </p>
        </div>
        <AiQuotaNotice />
      </section>

      <section aria-labelledby="provider-keys-heading" className="grid gap-5">
        <div className="grid gap-2">
          <p className="eyebrow">{t("providerKeysEyebrow")}</p>
          <h2
            id="provider-keys-heading"
            className="text-xl font-extrabold uppercase tracking-[-0.02em] sm:text-2xl"
          >
            {t("connectProviders")}
          </h2>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          {data.catalog.providers.map((provider) => (
            <ProviderCard
              key={provider.id}
              provider={provider}
              credential={data.credentials.find((entry) => entry.provider === provider.id)}
            />
          ))}
        </div>
      </section>

      <DefaultModelSection settings={data} />
      <LegalLinks className="justify-start" />
    </main>
  );
}

function ProviderCard({
  provider,
  credential,
}: {
  provider: AiCatalogProvider;
  credential?: AiCredential;
}) {
  const t = useTranslations("Ai.settings");
  const tStep = useTranslations("Ai.stepUp");
  const deleteMutation = useDeleteAiKeyMutation();
  const [authError, setAuthError] = useState<unknown>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [password, setPassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  useSessionExpiredRedirect(authError);

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync({
        provider: provider.id,
        ...(password ? { password } : {}),
      });
      setConfirmDelete(false);
      setPassword("");
      toast.success(t("keyDeleted", { provider: provider.label }));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setAuthError(error);
      if (error instanceof ApiError && error.code === "REAUTH_REQUIRED") {
        setDeleteError(tStep("reauthRequired"));
      } else if (error instanceof ApiError && error.code === "INVALID_CURRENT_PASSWORD") {
        setDeleteError(tStep("invalidCurrentPassword"));
      } else {
        toast.error(errorMessage(error, t("deleteKeyError")));
      }
    }
  }

  return (
    <article className="panel-elevated grid gap-5 p-5">
      <header className="grid gap-1">
        <h3 className="text-lg font-extrabold uppercase tracking-[-0.01em]">{provider.label}</h3>
        <p className="break-all font-mono text-label-strong text-[var(--muted)]">
          {provider.kind === "gemini"
            ? t("nativeGemini")
            : (provider.baseUrl ?? t("customBaseUrl"))}
        </p>
      </header>

      {credential ? (
        <div className="grid gap-3 border border-[var(--line-2)] bg-[var(--surface-2)] p-3">
          <p className="font-mono text-label-strong uppercase tracking-[0.06em] text-[var(--text-2)]">
            {t("savedKey", { last4: credential.keyLast4, status: credential.status })}
          </p>
          {credential.baseUrl ? (
            <p className="break-all text-xs text-[var(--muted)]">{credential.baseUrl}</p>
          ) : null}
          {credential.provider === "custom" && credential.customModels.length > 0 ? (
            <p className="text-xs text-[var(--muted)]">
              {t("models", {
                models: credential.customModels.map((model) => model.label ?? model.id).join(", "),
              })}
            </p>
          ) : null}
          {confirmDelete ? (
            <div className="grid gap-3">
              <TextField
                id={`ai-delete-password-${provider.id}`}
                label={tStep("label")}
                type="password"
                dir="ltr"
                autoComplete="current-password"
                description={tStep("hint")}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              {deleteError ? (
                <p role="alert" className="text-xs text-[var(--danger)]">
                  {deleteError}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="danger"
                  className="min-h-control px-3 text-label"
                  pending={deleteMutation.isPending}
                  pendingLabel={t("deleting")}
                  onClick={() => void handleDelete()}
                >
                  {t("confirmDeleteKey", { provider: provider.label })}
                </Button>
                <Button
                  variant="ghost"
                  compact
                  onClick={() => {
                    setConfirmDelete(false);
                    setDeleteError(null);
                  }}
                >
                  {t("cancel")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="danger"
                className="min-h-control px-3 text-label"
                onClick={() => {
                  setConfirmDelete(true);
                  setDeleteError(null);
                }}
              >
                {t("deleteKey")}
              </Button>
            </div>
          )}
        </div>
      ) : null}

      <ProviderKeyForm provider={provider} credential={credential} />
    </article>
  );
}

function DefaultModelSection({ settings }: { settings: AiSettings }) {
  const t = useTranslations("Ai.defaultModel");
  const tCap = useTranslations("Ai.capabilities");
  const savedProviders = settings.catalog.providers.filter((provider) =>
    settings.credentials.some((credential) => credential.provider === provider.id),
  );
  const [providerId, setProviderId] = useState<AiProviderId | "">(
    settings.preference?.provider ?? savedProviders[0]?.id ?? "",
  );
  const [category, setCategory] = useState<AiModelCapability | "all">("all");
  const [modelId, setModelId] = useState(settings.preference?.model ?? "");
  const tStep = useTranslations("Ai.stepUp");
  const [password, setPassword] = useState("");
  const [preferenceError, setPreferenceError] = useState<string | null>(null);
  const preferenceMutation = useSetAiPreferenceMutation();

  const effectiveProviderId = savedProviders.some((provider) => provider.id === providerId)
    ? providerId
    : settings.preference &&
        savedProviders.some((provider) => provider.id === settings.preference?.provider)
      ? settings.preference.provider
      : (savedProviders[0]?.id ?? "");
  const activeProvider = savedProviders.find((provider) => provider.id === effectiveProviderId);
  const activeCredential = settings.credentials.find(
    (credential) => credential.provider === effectiveProviderId,
  );
  const models = activeProvider ? credentialModels(activeProvider, activeCredential) : [];
  const filtered = filterModels(models, category);
  const effectiveModelId =
    modelId && models.some((model) => model.id === modelId)
      ? modelId
      : settings.preference?.provider === effectiveProviderId &&
          models.some((model) => model.id === settings.preference?.model)
        ? settings.preference.model
        : (models[0]?.id ?? "");
  const visibleModelId = filtered.some((model) => model.id === effectiveModelId)
    ? effectiveModelId
    : (filtered[0]?.id ?? "");

  function changeProvider(value: string) {
    const nextProvider = savedProviders.find((provider) => provider.id === value);
    setCategory("all");
    setProviderId(nextProvider?.id ?? "");
    if (!nextProvider) {
      setModelId("");
      return;
    }
    const nextCredential = settings.credentials.find(
      (credential) => credential.provider === nextProvider.id,
    );
    setModelId(credentialModels(nextProvider, nextCredential)[0]?.id ?? "");
  }

  async function savePreference() {
    if (!activeProvider || !visibleModelId) return;
    setPreferenceError(null);
    try {
      await preferenceMutation.mutateAsync({
        provider: activeProvider.id,
        model: visibleModelId,
        ...(password ? { password } : {}),
      });
      setPassword("");
      toast.success(t("saved"));
    } catch (error) {
      if (error instanceof ApiError && error.code === "REAUTH_REQUIRED") {
        setPreferenceError(tStep("reauthRequired"));
      } else if (error instanceof ApiError && error.code === "INVALID_CURRENT_PASSWORD") {
        setPreferenceError(tStep("invalidCurrentPassword"));
      } else {
        toast.error(errorMessage(error, t("saveError")));
      }
    }
  }

  return (
    <section aria-labelledby="default-model-heading" className="grid gap-5">
      <div className="grid gap-2">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h2
          id="default-model-heading"
          className="text-xl font-extrabold uppercase tracking-[-0.02em] sm:text-2xl"
        >
          {t("title")}
        </h2>
      </div>

      {savedProviders.length === 0 ? (
        <EmptyState
          headingLevel={3}
          title={t("noKeysTitle")}
          description={t("noKeysDescription")}
        />
      ) : (
        <div className="panel-elevated grid gap-4 p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1.5">
              <span className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
                {t("provider")}
              </span>
              <select
                aria-label={t("provider")}
                value={effectiveProviderId}
                onChange={(event) => changeProvider(event.target.value)}
                className="h-11 w-full border border-[var(--line-2)] bg-[var(--surface)] px-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
              >
                {savedProviders.map((provider) => {
                  const credential = settings.credentials.find(
                    (entry) => entry.provider === provider.id,
                  );
                  return (
                    <option key={provider.id} value={provider.id}>
                      {credential?.customName || provider.label}
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="grid gap-1.5">
              <span className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
                {t("category")}
              </span>
              <select
                aria-label={t("category")}
                value={category}
                disabled={models.length === 0}
                onChange={(event) => setCategory(event.target.value as AiModelCapability | "all")}
                className="h-11 w-full border border-[var(--line-2)] bg-[var(--surface)] px-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
              >
                <option value="all">{t("allCategories")}</option>
                {settings.catalog.capabilities.map((capability) => (
                  <option key={capability} value={capability}>
                    {tCap(CAPABILITY_KEYS[capability])}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5">
              <span className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
                {t("model")}
              </span>
              <select
                aria-label={t("model")}
                value={visibleModelId}
                disabled={filtered.length === 0}
                onChange={(event) => setModelId(event.target.value)}
                className="h-11 w-full border border-[var(--line-2)] bg-[var(--surface)] px-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
              >
                {filtered.map((model) => (
                  <option key={model.id} value={model.id}>
                    {modelOptionLabel(model)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {activeProvider && models.length === 0 ? (
            <p className="text-xs text-[var(--danger)]">{t("noModels")}</p>
          ) : null}
          <div className="max-w-md">
            <TextField
              id="ai-preference-password"
              label={tStep("label")}
              type="password"
              dir="ltr"
              autoComplete="current-password"
              description={tStep("hint")}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {preferenceError ? (
            <p role="alert" className="text-xs text-[var(--danger)]">
              {preferenceError}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              className="min-h-11 px-4 text-label"
              pending={preferenceMutation.isPending}
              pendingLabel={t("saving")}
              disabled={!activeProvider || !visibleModelId || filtered.length === 0}
              onClick={() => void savePreference()}
            >
              {t("save")}
            </Button>
            <p className="max-w-xl text-xs leading-5 text-[var(--muted)]">{t("recommendedNote")}</p>
            <p className="text-xs text-[var(--muted)]">
              {t("savedDefault", {
                value: settings.preference
                  ? `${providerCatalog(settings.catalog, settings.preference.provider)?.label ?? settings.preference.provider} / ${settings.preference.model}`
                  : t("serverFallback"),
              })}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
