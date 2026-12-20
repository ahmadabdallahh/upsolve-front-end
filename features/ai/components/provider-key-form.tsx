"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { AiCatalogProvider, AiCredential } from "@/lib/api/contracts";
import { useValidationMessage } from "@/components/use-validation-message";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { useSaveAiKeyMutation } from "../hooks";
import {
  parseCustomModelsText,
  providerKeyFormSchema,
  type ProviderKeyFormValues,
} from "../schemas";

function customModelsText(credential?: AiCredential): string {
  if (!credential) return "";
  return credential.customModels
    .map((model) =>
      [model.id, model.label, model.tier, model.capabilities?.join(",")]
        .filter(Boolean)
        .join(" | "),
    )
    .join("\n");
}

export function ProviderKeyForm({
  provider,
  credential,
}: {
  provider: AiCatalogProvider;
  credential?: AiCredential;
}) {
  const t = useTranslations("Ai.keyForm");
  const tStep = useTranslations("Ai.stepUp");
  const translate = useValidationMessage();
  const saveMutation = useSaveAiKeyMutation();
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const isCustom = provider.id === "custom";
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
  } = useForm<ProviderKeyFormValues>({
    resolver: zodResolver(providerKeyFormSchema),
    defaultValues: {
      apiKey: "",
      baseUrl: credential?.baseUrl ?? "",
      customName: credential?.customName ?? "",
      customModelsText: customModelsText(credential),
      currentPassword: "",
    },
    mode: "onTouched",
  });

  const apiKeyValue = useWatch({ control, name: "apiKey" }) ?? "";
  const baseUrlValue = useWatch({ control, name: "baseUrl" }) ?? "";
  const customModelsValue = useWatch({ control, name: "customModelsText" }) ?? "";

  const onSubmit = handleSubmit(async (values) => {
    if (isCustom) {
      if (!values.baseUrl) {
        setError("root", { message: t("baseUrlRequired") });
        return;
      }
      try {
        const url = new URL(values.baseUrl);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error("bad protocol");
      } catch {
        setError("root", { message: t("baseUrlProtocol") });
        return;
      }
      const parsed = parseCustomModelsText(values.customModelsText);
      if (parsed.error) {
        setError("root", { message: parsed.error });
        return;
      }
      if (parsed.models.length === 0) {
        setError("root", { message: t("modelsRequired") });
        return;
      }
    }
    try {
      await saveMutation.mutateAsync({
        provider: provider.id,
        payload: {
          apiKey: values.apiKey,
          ...(values.currentPassword ? { password: values.currentPassword } : {}),
          ...(isCustom
            ? {
                baseUrl: values.baseUrl,
                customName: values.customName || undefined,
                customModels: parseCustomModelsText(values.customModelsText).models,
              }
            : {}),
        },
      });
      toast.success(t("keySaved", { provider: provider.label }));
      reset({
        apiKey: "",
        baseUrl: values.baseUrl ?? "",
        customName: values.customName ?? "",
        customModelsText: values.customModelsText ?? "",
        currentPassword: "",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setAuthError(error);
      const message =
        error instanceof ApiError && error.code === "REAUTH_REQUIRED"
          ? tStep("reauthRequired")
          : error instanceof ApiError && error.code === "INVALID_CURRENT_PASSWORD"
            ? tStep("invalidCurrentPassword")
            : errorMessage(error, t("saveError"));
      setError("root", { message });
    }
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <TextField
        id={`ai-key-${provider.id}`}
        label={credential ? t("replaceApiKey") : t("apiKey")}
        type="password"
        dir="ltr"
        placeholder={t("apiKeyPlaceholder")}
        autoComplete="off"
        spellCheck={false}
        maxLength={512}
        error={errors.apiKey?.message}
        {...register("apiKey")}
      />
      <TextField
        id={`ai-current-password-${provider.id}`}
        label={tStep("label")}
        type="password"
        dir="ltr"
        autoComplete="current-password"
        description={tStep("hint")}
        error={errors.currentPassword?.message}
        {...register("currentPassword")}
      />
      <div className="grid gap-1.5">
        <p className="text-xs leading-5 text-[var(--muted)]">{t("keyHandlingNote")}</p>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs leading-5">
          <Link
            href="/privacy#ai-key"
            className="text-[var(--accent)] underline underline-offset-2"
          >
            {t("keyHandlingLink")}
          </Link>
          <Link href="/help#ai-key" className="text-[var(--accent)] underline underline-offset-2">
            {t("keyHandlingHelpLink")}
          </Link>
        </p>
      </div>
      {isCustom ? (
        <>
          <TextField
            id="ai-custom-base-url"
            label={t("baseUrl")}
            placeholder={t("baseUrlPlaceholder")}
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            description={t("baseUrlDescription")}
            error={errors.baseUrl?.message}
            {...register("baseUrl")}
          />
          <TextField
            id="ai-custom-name"
            label={t("displayName")}
            placeholder={t("displayNamePlaceholder")}
            autoComplete="off"
            maxLength={80}
            error={errors.customName?.message}
            {...register("customName")}
          />
          <div className="grid gap-2">
            <label
              htmlFor="ai-custom-models"
              className="font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]"
            >
              {t("models")}
            </label>
            <textarea
              id="ai-custom-models"
              rows={4}
              dir="ltr"
              spellCheck={false}
              placeholder={t("modelsPlaceholder")}
              className="w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
              aria-describedby="ai-custom-models-help"
              {...register("customModelsText")}
            />
            <p id="ai-custom-models-help" className="text-xs leading-5 text-[var(--muted)]">
              {t("modelsHelp")}
            </p>
          </div>
        </>
      ) : null}
      {errors.root?.message ? (
        <p
          role="alert"
          className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-label-strong leading-5 text-[var(--danger)]"
        >
          {translate(errors.root.message)}
        </p>
      ) : null}
      <div>
        <Button
          type="submit"
          className="min-h-control px-4 text-label"
          pending={saveMutation.isPending}
          pendingLabel={t("validating")}
          disabled={
            !apiKeyValue.trim() || (isCustom && (!baseUrlValue.trim() || !customModelsValue.trim()))
          }
        >
          {credential ? t("replaceKey") : t("saveKey")}
        </Button>
      </div>
    </form>
  );
}
