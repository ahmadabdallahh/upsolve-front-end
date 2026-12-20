import { z } from "zod";
import {
  aiModelCapabilitySchema,
  aiModelTierSchema,
  type AiModelCapability,
  type CustomAiModel,
} from "@/lib/api/contracts";

export const providerKeyFormSchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(4, "API key must be at least 4 characters.")
    .max(512, "Use at most 512 characters."),
  baseUrl: z.string().trim().max(500, "Use at most 500 characters.").optional(),
  customName: z.string().trim().max(80, "Use at most 80 characters.").optional(),
  customModelsText: z.string().optional(),
  currentPassword: z.string().max(72, "Password must not exceed 72 UTF-8 bytes.").optional(),
});

export type ProviderKeyFormValues = z.infer<typeof providerKeyFormSchema>;

const customModelLineSchema = z.object({
  id: z.string().trim().min(1).max(128),
  label: z.string().trim().min(1).max(128).optional(),
  tier: aiModelTierSchema.optional(),
  capabilities: z.array(aiModelCapabilitySchema).max(3).optional(),
});

export function parseCustomModelsText(text: string | undefined): {
  models: CustomAiModel[];
  error?: string;
} {
  const lines = (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const models: CustomAiModel[] = [];
  for (const line of lines) {
    const [rawId, rawLabel, rawTier, rawCapabilities] = line.split("|").map((part) => part.trim());
    if (!rawId) return { models: [], error: `Missing model id in line: ${line}` };
    const candidate: CustomAiModel = { id: rawId };
    if (rawLabel) candidate.label = rawLabel;
    if (rawTier) {
      const tier = aiModelTierSchema.safeParse(rawTier);
      if (!tier.success) return { models: [], error: `Tier must be "free" or "paid": ${line}` };
      candidate.tier = tier.data;
    }
    if (rawCapabilities) {
      const capabilities: AiModelCapability[] = [];
      for (const part of rawCapabilities
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean)) {
        const parsedCapability = aiModelCapabilitySchema.safeParse(part);
        if (!parsedCapability.success) {
          return { models: [], error: `Capabilities must be fast, reasoning, or coding: ${line}` };
        }
        capabilities.push(parsedCapability.data);
      }
      candidate.capabilities = capabilities;
    }
    const checked = customModelLineSchema.safeParse(candidate);
    if (!checked.success) return { models: [], error: `Invalid model line: ${line}` };
    models.push(checked.data);
  }
  if (models.length > 50) return { models: [], error: "Use at most 50 custom models." };
  return { models };
}
