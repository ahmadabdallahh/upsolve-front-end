import { apiFetch } from "@/lib/api/client";
import { json } from "@/lib/api/http";
import {
  aiCredentialSchema,
  aiDeleteKeyResponseSchema,
  aiPreferenceSchema,
  aiSettingsSchema,
  type AiCredential,
  type AiPreference,
  type AiProviderId,
  type AiSettings,
  type CustomAiModel,
} from "@/lib/api/contracts";

export interface SaveAiKeyPayload {
  apiKey: string;
  baseUrl?: string;
  customName?: string;
  customModels?: CustomAiModel[];
}

export function getAiSettings(signal?: AbortSignal): Promise<AiSettings> {
  return apiFetch("/ai/settings", aiSettingsSchema, { csrf: false, signal });
}

export function saveAiKey(
  provider: AiProviderId,
  payload: SaveAiKeyPayload,
): Promise<AiCredential> {
  return apiFetch(`/ai/keys/${provider}`, aiCredentialSchema, json("PUT", payload));
}

export function deleteAiKey(provider: AiProviderId) {
  return apiFetch(`/ai/keys/${provider}`, aiDeleteKeyResponseSchema, { method: "DELETE" });
}

export function setAiPreference(provider: AiProviderId, model: string): Promise<AiPreference> {
  return apiFetch("/ai/preference", aiPreferenceSchema, json("PUT", { provider, model }));
}
