"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import type { AiCatalogProvider, AiCredential, AiModelCapability, AiProviderId, AiSettings } from "@/lib/api/contracts";
import { errorMessage } from "@/lib/utils";
import { credentialModels, filterModels, modelOptionLabel, providerCatalog } from "../helpers";
import { useAiSettingsQuery, useDeleteAiKeyMutation, useSetAiPreferenceMutation } from "../hooks";
import { ProviderKeyForm } from "./provider-key-form";

export function SettingsView() {
  const { data, isPending, isError, error, refetch, isFetching } = useAiSettingsQuery();

  if (isPending) return <PageSkeleton label="Loading AI settings" />;
  if (isError) {
    return (
      <main id="main-content" className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
        <ErrorState
          title="Could not load AI settings"
          description={error instanceof Error ? error.message : "Please try again."}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      </main>
    );
  }

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-10 sm:px-8 sm:py-14">
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          Settings
        </p>
        <h1 className="display-title max-w-4xl">
          Bring your <span className="text-[var(--accent)]">own AI</span>.
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)] sm:text-base">
          Keys are encrypted in the backend and never shown again. Analyses use your saved default;
          if no key works, they fall back to the server Gemini key.
        </p>
      </header>

      <section aria-labelledby="provider-keys-heading" className="grid gap-5">
        <div className="grid gap-2">
          <p className="eyebrow">Provider keys</p>
          <h2 id="provider-keys-heading" className="text-xl font-extrabold uppercase tracking-[-0.02em] sm:text-2xl">
            Connect providers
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
    </main>
  );
}

function ProviderCard({ provider, credential }: { provider: AiCatalogProvider; credential?: AiCredential }) {
  const deleteMutation = useDeleteAiKeyMutation();

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(provider.id);
      toast.success(`${provider.label} key deleted.`);
    } catch (error) {
      toast.error(errorMessage(error, "Could not delete that key."));
    }
  }

  return (
    <article className="panel-elevated grid gap-5 p-5">
      <header className="grid gap-1">
        <h3 className="text-lg font-extrabold uppercase tracking-[-0.01em]">{provider.label}</h3>
        <p className="break-all font-mono text-[10.5px] text-[var(--muted)]">
          {provider.kind === "gemini" ? "Native Gemini SDK" : provider.baseUrl ?? "Custom OpenAI-compatible base URL"}
        </p>
      </header>

      {credential ? (
        <div className="grid gap-3 border border-[var(--line-2)] bg-[var(--surface-2)] p-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-2)]">
            Saved key ••••{credential.keyLast4} · {credential.status}
          </p>
          {credential.baseUrl ? <p className="break-all text-xs text-[var(--muted)]">{credential.baseUrl}</p> : null}
          {credential.provider === "custom" && credential.customModels.length > 0 ? (
            <p className="text-xs text-[var(--muted)]">
              Models: {credential.customModels.map((model) => model.label ?? model.id).join(", ")}
            </p>
          ) : null}
          <div>
            <Button
              variant="danger"
              className="min-h-10 px-3 text-[11px]"
              pending={deleteMutation.isPending}
              pendingLabel="Deleting"
              onClick={() => void handleDelete()}
            >
              Delete key
            </Button>
          </div>
        </div>
      ) : null}

      <ProviderKeyForm provider={provider} credential={credential} />
    </article>
  );
}

function DefaultModelSection({ settings }: { settings: AiSettings }) {
  const savedProviders = settings.catalog.providers.filter((provider) =>
    settings.credentials.some((credential) => credential.provider === provider.id),
  );
  const [providerId, setProviderId] = useState<AiProviderId | "">(
    settings.preference?.provider ?? savedProviders[0]?.id ?? "",
  );
  const [category, setCategory] = useState<AiModelCapability | "all">("all");
  const [modelId, setModelId] = useState(settings.preference?.model ?? "");
  const preferenceMutation = useSetAiPreferenceMutation();

  const effectiveProviderId = savedProviders.some((provider) => provider.id === providerId)
    ? providerId
    : settings.preference && savedProviders.some((provider) => provider.id === settings.preference?.provider)
      ? settings.preference.provider
      : savedProviders[0]?.id ?? "";
  const activeProvider = savedProviders.find((provider) => provider.id === effectiveProviderId);
  const activeCredential = settings.credentials.find((credential) => credential.provider === effectiveProviderId);
  const models = activeProvider ? credentialModels(activeProvider, activeCredential) : [];
  const filtered = filterModels(models, category);
  const effectiveModelId = modelId && models.some((model) => model.id === modelId)
    ? modelId
    : settings.preference?.provider === effectiveProviderId && models.some((model) => model.id === settings.preference?.model)
      ? settings.preference.model
      : models[0]?.id ?? "";
  const visibleModelId = filtered.some((model) => model.id === effectiveModelId)
    ? effectiveModelId
    : filtered[0]?.id ?? "";

  function changeProvider(value: string) {
    const nextProvider = savedProviders.find((provider) => provider.id === value);
    setCategory("all");
    setProviderId(nextProvider?.id ?? "");
    if (!nextProvider) {
      setModelId("");
      return;
    }
    const nextCredential = settings.credentials.find((credential) => credential.provider === nextProvider.id);
    setModelId(credentialModels(nextProvider, nextCredential)[0]?.id ?? "");
  }

  async function savePreference() {
    if (!activeProvider || !visibleModelId) return;
    try {
      await preferenceMutation.mutateAsync({ provider: activeProvider.id, model: visibleModelId });
      toast.success("Default model saved.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not save the default model."));
    }
  }

  return (
    <section aria-labelledby="default-model-heading" className="grid gap-5">
      <div className="grid gap-2">
        <p className="eyebrow">Default model</p>
        <h2 id="default-model-heading" className="text-xl font-extrabold uppercase tracking-[-0.02em] sm:text-2xl">
          Choose your saved default
        </h2>
      </div>

      {savedProviders.length === 0 ? (
        <EmptyState
          title="No provider keys yet"
          description="Save at least one provider key above to choose a default. Until then, analyses use the server Gemini key."
        />
      ) : (
        <div className="panel-elevated grid gap-4 p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">Provider</span>
              <select
                aria-label="Default provider"
                value={effectiveProviderId}
                onChange={(event) => changeProvider(event.target.value)}
                className="h-11 w-full border border-[var(--line-2)] bg-[var(--surface)] px-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
              >
                {savedProviders.map((provider) => {
                  const credential = settings.credentials.find((entry) => entry.provider === provider.id);
                  return (
                    <option key={provider.id} value={provider.id}>
                      {credential?.customName || provider.label}
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="grid gap-1.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">Category</span>
              <select
                aria-label="Filter default models by category"
                value={category}
                disabled={models.length === 0}
                onChange={(event) => setCategory(event.target.value as AiModelCapability | "all")}
                className="h-11 w-full border border-[var(--line-2)] bg-[var(--surface)] px-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
              >
                <option value="all">All categories</option>
                {settings.catalog.capabilities.map((capability) => (
                  <option key={capability} value={capability}>{capability}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">Model</span>
              <select
                aria-label="Default model"
                value={visibleModelId}
                disabled={filtered.length === 0}
                onChange={(event) => setModelId(event.target.value)}
                className="h-11 w-full border border-[var(--line-2)] bg-[var(--surface)] px-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
              >
                {filtered.map((model) => (
                  <option key={model.id} value={model.id}>{modelOptionLabel(model)}</option>
                ))}
              </select>
            </label>
          </div>
          {activeProvider && models.length === 0 ? (
            <p className="text-xs text-[var(--danger)]">
              This custom provider has no model IDs. Replace its key above and add model lines.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              className="min-h-11 px-4 text-[11px]"
              pending={preferenceMutation.isPending}
              pendingLabel="Saving"
              disabled={!activeProvider || !visibleModelId || filtered.length === 0}
              onClick={() => void savePreference()}
            >
              Save default
            </Button>
            <p className="text-xs text-[var(--muted)]">
              Saved default: {settings.preference
                ? `${providerCatalog(settings.catalog, settings.preference.provider)?.label ?? settings.preference.provider} / ${settings.preference.model}`
                : "Server Gemini fallback"}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
