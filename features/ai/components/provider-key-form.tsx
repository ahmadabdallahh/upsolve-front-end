"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { AiCatalogProvider, AiCredential } from "@/lib/api/contracts";
import { errorMessage } from "@/lib/utils";
import { useSaveAiKeyMutation } from "../hooks";
import { customModelsHelp, parseCustomModelsText, providerKeyFormSchema, type ProviderKeyFormValues } from "../schemas";

function customModelsText(credential?: AiCredential): string {
  if (!credential) return "";
  return credential.customModels
    .map((model) => [model.id, model.label, model.tier, model.capabilities?.join(",")].filter(Boolean).join(" | "))
    .join("\n");
}

export function ProviderKeyForm({
  provider,
  credential,
}: {
  provider: AiCatalogProvider;
  credential?: AiCredential;
}) {
  const saveMutation = useSaveAiKeyMutation();
  const isCustom = provider.id === "custom";
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ProviderKeyFormValues>({
    resolver: zodResolver(providerKeyFormSchema),
    defaultValues: {
      apiKey: "",
      baseUrl: credential?.baseUrl ?? "",
      customName: credential?.customName ?? "",
      customModelsText: customModelsText(credential),
    },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    if (isCustom) {
      if (!values.baseUrl) {
        setError("root", { message: "Enter the base URL for the custom provider." });
        return;
      }
      try {
        const url = new URL(values.baseUrl);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error("bad protocol");
      } catch {
        setError("root", { message: "Base URL must start with http:// or https://." });
        return;
      }
      const parsed = parseCustomModelsText(values.customModelsText);
      if (parsed.error) {
        setError("root", { message: parsed.error });
        return;
      }
      if (parsed.models.length === 0) {
        setError("root", { message: "Add at least one model line for the custom provider." });
        return;
      }
    }
    try {
      await saveMutation.mutateAsync({
        provider: provider.id,
        payload: {
          apiKey: values.apiKey,
          ...(isCustom
            ? {
                baseUrl: values.baseUrl,
                customName: values.customName || undefined,
                customModels: parseCustomModelsText(values.customModelsText).models,
              }
            : {}),
        },
      });
      toast.success(`${provider.label} key saved.`);
      reset({
        apiKey: "",
        baseUrl: values.baseUrl ?? "",
        customName: values.customName ?? "",
        customModelsText: values.customModelsText ?? "",
      });
    } catch (error) {
      const message = errorMessage(error, "Could not save that API key.");
      setError("root", { message });
      toast.error(message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <TextField
        id={`ai-key-${provider.id}`}
        label={credential ? "Replace API key" : "API key"}
        type="password"
        placeholder="Paste your API key"
        autoComplete="off"
        spellCheck={false}
        maxLength={512}
        error={errors.apiKey?.message}
        {...register("apiKey")}
      />
      {isCustom ? (
        <>
          <TextField
            id="ai-custom-base-url"
            label="Base URL"
            placeholder="https://api.example.com/v1"
            autoComplete="off"
            spellCheck={false}
            description="OpenAI-compatible endpoint base URL. Production requires public HTTPS."
            error={errors.baseUrl?.message}
            {...register("baseUrl")}
          />
          <TextField
            id="ai-custom-name"
            label="Display name"
            placeholder="My endpoint"
            autoComplete="off"
            maxLength={80}
            error={errors.customName?.message}
            {...register("customName")}
          />
          <div className="grid gap-2">
            <label htmlFor="ai-custom-models" className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
              Models
            </label>
            <textarea
              id="ai-custom-models"
              rows={4}
              spellCheck={false}
              placeholder={"my-model | My Model | paid | fast,coding"}
              className="w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
              aria-describedby="ai-custom-models-help"
              {...register("customModelsText")}
            />
            <p id="ai-custom-models-help" className="text-xs leading-5 text-[var(--muted)]">{customModelsHelp}</p>
          </div>
        </>
      ) : null}
      {errors.root?.message ? (
        <p role="alert" className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-[11.5px] leading-5 text-[var(--danger)]">
          {errors.root.message}
        </p>
      ) : null}
      <div>
        <Button
          type="submit"
          className="min-h-11 px-4 text-[11px]"
          pending={saveMutation.isPending}
          pendingLabel="Validating"
        >
          {credential ? "Replace key" : "Save key"}
        </Button>
      </div>
    </form>
  );
}
