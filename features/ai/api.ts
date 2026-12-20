import { apiFetch } from "@/lib/api/client";
import { json } from "@/lib/api/http";
import {
  aiCredentialSchema,
  aiDeleteKeyResponseSchema,
  aiPreferenceSchema,
  aiSettingsSchema,
  aiUsageSchema,
  type AiCredential,
  type AiPreference,
  type AiProviderId,
  type AiSettings,
  type AiUsage,
  type CustomAiModel,
} from "@/lib/api/contracts";

export interface SaveAiKeyPayload {
  apiKey: string;
  baseUrl?: string;
  customName?: string;
  customModels?: CustomAiModel[];
  password?: string;
}

export function getAiSettings(signal?: AbortSignal): Promise<AiSettings> {
  return apiFetch("/ai/settings", aiSettingsSchema, { csrf: false, signal });
}

export function getAiUsage(signal?: AbortSignal): Promise<AiUsage> {
  return apiFetch("/ai/usage", aiUsageSchema, { csrf: false, signal });
}

export function saveAiKey(
  provider: AiProviderId,
  payload: SaveAiKeyPayload,
): Promise<AiCredential> {
  return apiFetch(`/ai/keys/${provider}`, aiCredentialSchema, json("PUT", payload));
}

export function deleteAiKey(provider: AiProviderId, password?: string) {
  return apiFetch(
    `/ai/keys/${provider}`,
    aiDeleteKeyResponseSchema,
    json("DELETE", password ? { password } : {}),
  );
}

export function setAiPreference(
  provider: AiProviderId,
  model: string,
  password?: string,
): Promise<AiPreference> {
  return apiFetch(
    "/ai/preference",
    aiPreferenceSchema,
    json("PUT", { provider, model, ...(password ? { password } : {}) }),
  );
}
