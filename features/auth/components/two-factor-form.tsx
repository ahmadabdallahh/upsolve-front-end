"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { ApiError } from "@/lib/api/client";
import { useResendTwoFactorMutation, useVerifyTwoFactorMutation } from "../hooks";
import { twoFactorCodeFormSchema, type TwoFactorCodeFormValues } from "../schemas";
import type { User } from "@/lib/api/contracts";

const RESEND_COOLDOWN_SECONDS = 60;

export function TwoFactorForm({
  email,
  challengeToken,
  onVerified,
  onBack,
  verifyCode,
}: {
  email: string;
  challengeToken: string;
  onVerified: (user: User) => void;
  onBack: () => void;
  verifyCode?: (
    payload: TwoFactorCodeFormValues & { email: string; challengeToken: string },
  ) => Promise<User>;
}) {
  const t = useTranslations("AuthExtra.twoFactor");
  const tGoogle = useTranslations("AuthExtra.google");
  const translate = useValidationMessage();
  const verifyMutation = useVerifyTwoFactorMutation();
  const resendMutation = useResendTwoFactorMutation();
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendKind, setResendKind] = useState<"success" | "error">("success");
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TwoFactorCodeFormValues>({
    resolver: zodResolver(twoFactorCodeFormSchema),
    defaultValues: { code: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    document.getElementById("two-factor-code")?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  function localizedError(error: unknown): string {
    if (error instanceof ApiError) {
      if (error.code === "INVALID_TWO_FACTOR_CHALLENGE") return t("invalidChallenge");
      if (error.code === "RATE_LIMITED" || error.status === 429) return t("rateLimited");
      if (error.code === "INVALID_VERIFICATION_CODE") return t("error");
      if (error.code === "ACCOUNT_DEACTIVATED") return tGoogle("callbackDeactivated");
      if (error.code === "EMAIL_VERIFICATION_REQUIRED")
        return tGoogle("callbackVerificationRequired");
    }
    return t("error");
  }

  const submitValues = async (values: TwoFactorCodeFormValues) => {
    clearErrors("root");
    try {
      const payload = { email, code: values.code, challengeToken };
      const user = verifyCode
        ? await verifyCode(payload)
        : await verifyMutation.mutateAsync(payload);
      onVerified(user);
    } catch (error) {
      setError("root", { message: localizedError(error) });
    }
  };
  const onSubmit = handleSubmit(submitValues);

  async function handleResend() {
    if (cooldown > 0 || resendMutation.isPending) return;
    clearErrors("root");
    setResendMessage(null);
    try {
      await resendMutation.mutateAsync({ email, challengeToken });
      setResendKind("success");
      setResendMessage(t("resendSent"));
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      const message = localizedError(error);
      const retryAfter = error instanceof ApiError ? Number(error.retryAfter) : NaN;
      if (Number.isFinite(retryAfter) && retryAfter > 0) setCooldown(Math.ceil(retryAfter));
      setResendKind("error");
      setResendMessage(message);
    }
  }

  return (
    <div className="mt-5 grid gap-4">
      <div className="grid gap-1">
        <h2 className="text-xl font-extrabold uppercase tracking-[-0.02em]">
          {t("requiredTitle")}
        </h2>
        <p className="ups-auth-sub">
          {t.rich("requiredBody", {
            email,
            emailDir: (chunks) => <bdi dir="ltr">{chunks}</bdi>,
          })}
        </p>
        <p className="text-xs leading-5 text-[var(--muted)]">{t("description")}</p>
      </div>
      <form onSubmit={onSubmit} className="grid gap-4" noValidate>
        <TextField
          id="two-factor-code"
          label={t("codeLabel")}
          required
          placeholder={t("codePlaceholder")}
          description={t("codeDescription")}
          inputMode="numeric"
          dir="ltr"
          autoComplete="one-time-code"
          className="ups-otp-input ups-otp-code"
          error={errors.code?.message}
          {...register("code", {
            onChange: (event) => {
              const cleaned = event.target.value.replace(/[\s-]/g, "").slice(0, 6);
              if (cleaned !== event.target.value)
                setValue("code", cleaned, { shouldValidate: true });
              if (cleaned.length === 6) void handleSubmit(submitValues)();
            },
          })}
        />
        {errors.root?.message ? (
          <p
            role="alert"
            className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-label leading-5 text-[var(--danger)]"
          >
            {translate(errors.root.message)}
          </p>
        ) : null}
        <Button
          type="submit"
          className="w-full"
          pending={isSubmitting || verifyMutation.isPending}
          pendingLabel={t("submitting")}
        >
          {t("submit")}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          onClick={() => void handleResend()}
          aria-disabled={cooldown > 0 || resendMutation.isPending || undefined}
          pending={resendMutation.isPending}
          pendingLabel={t("resending")}
        >
          {cooldown > 0 ? t("resendIn", { seconds: cooldown }) : t("resend")}
        </Button>
      </form>
      {resendMessage ? (
        <div className="ups-auth-status" data-kind={resendKind} role="status" aria-live="polite">
          {resendMessage}
        </div>
      ) : null}
      <p className="ups-auth-switch">
        <button type="button" onClick={onBack}>
          {t("backToLogin")}
        </button>
      </p>
    </div>
  );
}
