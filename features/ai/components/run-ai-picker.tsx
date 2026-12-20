"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { AiModelCapability, AiSettings } from "@/lib/api/contracts";
import { AiQuotaNotice } from "./quota-notice";
import {
  CAPABILITY_KEYS,
  credentialModels,
  filterModels,
  modelOptionLabel,
  providerCatalog,
  validAiPreference,
} from "../helpers";

export interface RunAiSelectionValue {
  provider: string;
  model: string;
}

export function RunAiPicker({
  settings,
  selection,
  onChange,
  disabled,
  showQuota = false,
}: {
  settings: AiSettings | undefined;
  selection: RunAiSelectionValue | null;
  onChange: (selection: RunAiSelectionValue | null) => void;
  disabled: boolean;
  showQuota?: boolean;
}) {
  const t = useTranslations("Ai.runPicker");
  const tCap = useTranslations("Ai.capabilities");
  const preference = validAiPreference(settings);
  const [category, setCategory] = useState<AiModelCapability | "all">("all");
  const [choseServerDefault, setChoseServerDefault] = useState(false);
  const providerId =
    selection?.provider ?? (choseServerDefault ? "" : (preference?.provider ?? ""));
  const credentials = settings?.credentials ?? [];
  const provider = settings ? providerCatalog(settings.catalog, providerId) : undefined;
  const credential = credentials.find((entry) => entry.provider === providerId);
  const models = settings && provider ? credentialModels(provider, credential) : [];
  const filtered = filterModels(models, category);
  const fallbackModel =
    preference?.provider === providerId && selection === null ? preference.model : null;
  const selectedModel = selection?.provider === providerId ? selection.model : fallbackModel;
  const visibleModelId = filtered.some((model) => model.id === selectedModel)
    ? (selectedModel ?? "")
    : (filtered[0]?.id ?? "");

  function selectProvider(nextId: string) {
    setCategory("all");
    setChoseServerDefault(nextId === "");
    if (!nextId || !settings) {
      onChange(null);
      return;
    }
    const nextProvider = providerCatalog(settings.catalog, nextId);
    const nextCredential = settings.credentials.find((entry) => entry.provider === nextId);
    const nextModels = nextProvider ? credentialModels(nextProvider, nextCredential) : [];
    // Preserve the chosen provider even when it has zero models so the add-models hint shows.
    onChange({ provider: nextId, model: nextModels[0]?.id ?? "" });
  }

  function selectCategory(nextCategory: AiModelCapability | "all") {
    setCategory(nextCategory);
    if (!providerId) return;
    const nextFiltered = filterModels(models, nextCategory);
    const nextModel = nextFiltered.some((model) => model.id === selectedModel)
      ? (selectedModel ?? "")
      : (nextFiltered[0]?.id ?? "");
    onChange({ provider: providerId, model: nextModel });
  }

  return (
    <div className="grid gap-3 border border-[var(--line)] bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
          {t("label")}
        </p>
        <Link
          href="/settings?tab=ai"
          className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--accent)] underline-offset-2 hover:underline"
        >
          {t("manageKeys")}
        </Link>
      </div>
      <div className="grid min-w-0 gap-3 sm:grid-cols-3">
        <label className="grid gap-1.5">
          <span className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
            {t("provider")}
          </span>
          <select
            aria-label={t("provider")}
            value={providerId}
            disabled={disabled || !settings}
            onChange={(event) => selectProvider(event.target.value)}
            className="h-11 w-full border border-[var(--line-2)] bg-[var(--surface)] px-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
          >
            <option value="">{t("serverDefault")}</option>
            {credentials.map((entry) => {
              const info = settings?.catalog.providers.find((item) => item.id === entry.provider);
              return (
                <option key={entry.provider} value={entry.provider}>
                  {entry.customName || info?.label || entry.provider} · ••••{entry.keyLast4}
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
            disabled={disabled || !provider || models.length === 0}
            onChange={(event) => selectCategory(event.target.value as AiModelCapability | "all")}
            className="h-11 w-full border border-[var(--line-2)] bg-[var(--surface)] px-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
          >
            <option value="all">{t("allCategories")}</option>
            {(settings?.catalog.capabilities ?? []).map((capability) => (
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
            disabled={disabled || !provider || filtered.length === 0}
            onChange={(event) => {
              if (!providerId) return;
              onChange({ provider: providerId, model: event.target.value });
            }}
            className="h-11 w-full border border-[var(--line-2)] bg-[var(--surface)] px-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
          >
            {!provider ? <option value="">{t("serverDefaultShort")}</option> : null}
            {provider && filtered.length === 0 ? <option value="">—</option> : null}
            {filtered.map((model) => (
              <option key={model.id} value={model.id}>
                {modelOptionLabel(model)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {settings && credentials.length === 0 ? (
        <p className="text-xs leading-5 text-[var(--text-2)]">{t("noKeysHint")}</p>
      ) : null}
      {provider && models.length === 0 ? (
        <p className="text-xs text-[var(--danger)]">{t("addModels")}</p>
      ) : null}
      <p className="text-xs leading-5 text-[var(--muted)]">{t("recommendedNote")}</p>
      {showQuota ? <AiQuotaNotice /> : null}
    </div>
  );
}
