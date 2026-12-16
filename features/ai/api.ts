import { apiFetch } from "@/lib/api/client";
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

const jsonPut = (body: unknown): RequestInit => ({
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export function getAiSettings(): Promise<AiSettings> {
  return apiFetch("/ai/settings", aiSettingsSchema, { csrf: false });
}

export function saveAiKey(provider: AiProviderId, payload: SaveAiKeyPayload): Promise<AiCredential> {
  return apiFetch(`/ai/keys/${provider}`, aiCredentialSchema, jsonPut(payload));
}

export function deleteAiKey(provider: AiProviderId) {
  return apiFetch(`/ai/keys/${provider}`, aiDeleteKeyResponseSchema, { method: "DELETE" });
}

export function setAiPreference(provider: AiProviderId, model: string): Promise<AiPreference> {
  return apiFetch("/ai/preference", aiPreferenceSchema, jsonPut({ provider, model }));
}
