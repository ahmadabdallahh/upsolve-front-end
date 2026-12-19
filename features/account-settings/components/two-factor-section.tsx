"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { useSessionQuery } from "@/features/auth/hooks";
import {
  useConfirmTwoFactorMutation,
  useDisableTwoFactorMutation,
  useEnableTwoFactorMutation,
} from "../hooks";
import { twoFactorConfirmFormSchema, twoFactorPasswordFormSchema } from "../schemas";
import { FormSection } from "./fields";

function validationMessage(
  result: { success: boolean; error?: { issues: { message?: string }[] } },
  fallback: string,
): string {
  return result.error?.issues[0]?.message ?? fallback;
}

export function TwoFactorSection() {
  const t = useTranslations("TwoFactor");
  const translate = useValidationMessage();
  const { data: user, isPending, isError, refetch, isFetching } = useSessionQuery();
  const enable = useEnableTwoFactorMutation();
  const confirm = useConfirmTwoFactorMutation();
  const disable = useDisableTwoFactorMutation();
  const [step, setStep] = useState<"idle" | "enable" | "confirm" | "disable">("idle");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const wasActiveRef = useRef(false);
  const enabled = user?.twoFactorEnabled ?? false;

  useEffect(() => {
    if (step === "enable" || step === "disable") {
      wasActiveRef.current = true;
      passwordRef.current?.focus();
    } else if (step === "confirm") {
      wasActiveRef.current = true;
      codeRef.current?.focus();
    } else if (wasActiveRef.current) {
      wasActiveRef.current = false;
      document.getElementById("two-factor-action")?.focus();
    }
  }, [step]);

  function resetFlow() {
    setStep("idle");
    setPassword("");
    setCode("");
    setError(null);
  }

  function localizedError(cause: unknown, fallback: string): string {
    if (cause instanceof ApiError) {
      switch (cause.code) {
        case "REAUTH_REQUIRED":
          return t("reauthRequired");
        case "INVALID_CURRENT_PASSWORD":
          return t("invalidCurrentPassword");
        case "TWO_FACTOR_ALREADY_ENABLED":
          return t("alreadyEnabled");
        case "INVALID_VERIFICATION_CODE":
          return t("invalidCode");
        case "RATE_LIMITED":
          return t("rateLimited");
      }
    }
    return errorMessage(cause, fallback);
  }

  async function handleEnable() {
    setError(null);
    const parsed = twoFactorPasswordFormSchema.safeParse({ password: password || undefined });
    if (!parsed.success) {
      setError(translate(validationMessage(parsed, t("actionError"))) ?? t("actionError"));
      return;
    }
    try {
      await enable.mutateAsync(parsed.data);
      setCode("");
      setStep("confirm");
      toast.success(t("enableCodeSent"));
    } catch (cause) {
      const message = localizedError(cause, t("actionError"));
      setError(message);
      toast.error(message);
    }
  }

  async function handleConfirm() {
    setError(null);
    const parsed = twoFactorConfirmFormSchema.safeParse({ code });
    if (!parsed.success) {
      setError(translate(validationMessage(parsed, t("confirmError"))) ?? t("confirmError"));
      return;
    }
    try {
      await confirm.mutateAsync(parsed.data);
      resetFlow();
      toast.success(t("enabledNotice"));
    } catch (cause) {
      const message = localizedError(cause, t("confirmError"));
      setError(message);
      toast.error(message);
    }
  }

  async function handleDisable() {
    setError(null);
    const parsed = twoFactorPasswordFormSchema.safeParse({ password: password || undefined });
    if (!parsed.success) {
      setError(translate(validationMessage(parsed, t("actionError"))) ?? t("actionError"));
      return;
    }
    try {
      await disable.mutateAsync(parsed.data);
      resetFlow();
      toast.success(t("disabledNotice"));
    } catch (cause) {
      const message = localizedError(cause, t("actionError"));
      setError(message);
      toast.error(message);
    }
  }

  if (isPending && !user) {
    return (
      <FormSection title={t("title")} description={t("description")}>
        <div role="status" aria-label={t("title")}>
          <Skeleton className="h-16 w-full" />
        </div>
      </FormSection>
    );
  }
  if (isError)
    return (
      <ErrorState
        headingLevel={3}
        title={t("loadError")}
        description={t("loadErrorDescription")}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );

  return (
    <FormSection title={t("title")} description={t("description")}>
      <div className="flex flex-wrap items-center gap-3">
        <span
          role="status"
          aria-label={t("statusLabel")}
          className={`border px-2 py-1 font-mono text-label-strong uppercase tracking-[0.1em] ${
            enabled
              ? "border-[var(--ok)] text-[var(--ok)]"
              : "border-[var(--line-2)] text-[var(--text-2)]"
          }`}
        >
          {enabled ? t("statusEnabled") : t("statusDisabled")}
        </span>
        {step === "idle" ? (
          enabled ? (
            <Button
              id="two-factor-action"
              variant="secondary"
              compact
              onClick={() => setStep("disable")}
            >
              {t("disable")}
            </Button>
          ) : (
            <Button id="two-factor-action" compact onClick={() => setStep("enable")}>
              {t("enable")}
            </Button>
          )
        ) : null}
      </div>
      {step === "enable" || step === "disable" ? (
        <div className="grid gap-3 border border-[var(--line-2)] bg-[var(--surface-2)] p-3">
          <TextField
            id="two-factor-password"
            ref={passwordRef}
            label={t("passwordLabel")}
            placeholder={t("passwordPlaceholder")}
            description={t("passwordDescription")}
            type="password"
            autoComplete="current-password"
            dir="ltr"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <div className="flex flex-wrap gap-3">
            <Button
              compact
              variant={step === "disable" ? "danger" : "primary"}
              pending={step === "enable" ? enable.isPending : disable.isPending}
              pendingLabel={step === "enable" ? t("enabling") : t("disabling")}
              onClick={() => void (step === "enable" ? handleEnable() : handleDisable())}
            >
              {step === "enable" ? t("enable") : t("disable")}
            </Button>
            <Button compact variant="ghost" onClick={resetFlow}>
              {t("cancel")}
            </Button>
          </div>
        </div>
      ) : null}
      {step === "confirm" ? (
        <div className="grid gap-3 border border-[var(--line-2)] bg-[var(--surface-2)] p-3">
          <div className="grid gap-1">
            <h3 className="text-sm font-bold uppercase tracking-[-0.01em]">{t("confirmTitle")}</h3>
            <p className="text-xs leading-5 text-[var(--muted)]">{t("confirmDescription")}</p>
          </div>
          <TextField
            id="two-factor-confirm-code"
            ref={codeRef}
            label={t("codeLabel")}
            placeholder={t("codePlaceholder")}
            inputMode="numeric"
            autoComplete="one-time-code"
            dir="ltr"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <div className="flex flex-wrap gap-3">
            <Button
              compact
              pending={confirm.isPending}
              pendingLabel={t("confirming")}
              onClick={() => void handleConfirm()}
            >
              {t("confirm")}
            </Button>
            <Button compact variant="ghost" onClick={resetFlow}>
              {t("cancel")}
            </Button>
          </div>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-[var(--danger)]">
          {translate(error)}
        </p>
      ) : null}
    </FormSection>
  );
}
