import type {
  AiCatalog,
  AiCatalogProvider,
  AiCredential,
  AiModelCapability,
  AiModelTier,
  AiSettings,
} from "@/lib/api/contracts";

export interface DisplayModel {
  id: string;
  label: string;
  tier?: AiModelTier;
  capabilities: AiModelCapability[];
}

export const CAPABILITY_KEYS: Record<AiModelCapability, "fast" | "reasoning" | "coding"> = {
  fast: "fast",
  reasoning: "reasoning",
  coding: "coding",
};

export function credentialModels(
  catalogProvider: AiCatalogProvider,
  credential: AiCredential | undefined,
): DisplayModel[] {
  if (!credential) return [];
  if (catalogProvider.id === "custom") {
    return credential.customModels.map((model) => ({
      id: model.id,
      label: model.label ?? model.id,
      tier: model.tier,
      capabilities: model.capabilities ?? [],
    }));
  }
  return catalogProvider.models.map((model) => ({
    id: model.id,
    label: model.label,
    tier: model.tier,
    capabilities: model.capabilities,
  }));
}

export function filterModels(
  models: DisplayModel[],
  category: AiModelCapability | "all",
): DisplayModel[] {
  if (category === "all") return models;
  return models.filter((model) => model.capabilities.includes(category));
}

export function modelOptionLabel(model: DisplayModel): string {
  const tags = [model.tier, ...model.capabilities].filter(Boolean);
  return tags.length ? `${model.label} · ${tags.join(", ")}` : model.label;
}

export function providerCatalog(catalog: AiCatalog, id: string): AiCatalogProvider | undefined {
  return catalog.providers.find((provider) => provider.id === id);
}

export function validAiPreference(
  settings: Pick<AiSettings, "catalog" | "credentials" | "preference"> | undefined,
): { provider: AiCatalogProvider["id"]; model: string } | null {
  if (!settings?.preference) return null;
  const provider = providerCatalog(settings.catalog, settings.preference.provider);
  const credential = settings.credentials.find(
    (entry) => entry.provider === settings.preference?.provider,
  );
  if (!provider || !credential) return null;
  const models = credentialModels(provider, credential);
  return models.some((model) => model.id === settings.preference?.model)
    ? settings.preference
    : null;
}
