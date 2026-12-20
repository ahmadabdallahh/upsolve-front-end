"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { safeNextPath } from "@/lib/return-to";
import { track } from "@/lib/analytics";
import { useResendVerificationMutation, useVerifyEmailMutation } from "../hooks";
import {
  resendVerificationSchema,
  toVerifyEmailPayload,
  verifyEmailFormSchema,
  type VerifyEmailFormValues,
} from "../schemas";

const RESEND_COOLDOWN_SECONDS = 60;

export function VerifyEmailForm({
  initialEmail = "",
  initialNext,
}: {
  initialEmail?: string;
  initialNext?: string;
}) {
  const t = useTranslations("Auth.verifyForm");
  const tCommon = useTranslations("Common");
  const translate = useValidationMessage();
  const router = useRouter();
  const verifyMutation = useVerifyEmailMutation();
  const resendMutation = useResendVerificationMutation();
  const next = safeNextPath(initialNext);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendKind, setResendKind] = useState<"success" | "error">("success");
  const [cooldown, setCooldown] = useState(0);
  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<VerifyEmailFormValues>({
    resolver: zodResolver(verifyEmailFormSchema),
    defaultValues: { email: initialEmail, code: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    if (initialEmail) setValue("email", initialEmail);
  }, [initialEmail, setValue]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const submitValues = async (values: VerifyEmailFormValues) => {
    clearErrors("root");
    setResendMessage(null);
    try {
      await verifyMutation.mutateAsync(toVerifyEmailPayload(values));
      track("email_verified");
      const params = new URLSearchParams({ email: values.email, verified: "1" });
      if (next) params.set("next", next);
      router.replace(`/login?${params.toString()}`);
    } catch (error) {
      setError("root", { message: errorMessage(error, t("verifyError")) });
    }
  };
  const onSubmit = handleSubmit(submitValues);

  async function handleResend() {
    if (cooldown > 0 || resendMutation.isPending) return;
    clearErrors("root");
    setResendMessage(null);
    const valid = await trigger("email");
    if (!valid) return;
    const parsed = resendVerificationSchema.safeParse({ email: getValues("email") });
    if (!parsed.success) {
      setError("email", {
        message: translate(parsed.error.issues[0]?.message) ?? t("invalidEmail"),
      });
      return;
    }
    try {
      await resendMutation.mutateAsync(parsed.data);
      setResendKind("success");
      setResendMessage(t("resendFallback"));
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      const retryAfter = error instanceof ApiError ? Number(error.retryAfter) : NaN;
      if (Number.isFinite(retryAfter) && retryAfter > 0) setCooldown(Math.ceil(retryAfter));
      setResendKind("error");
      setResendMessage(errorMessage(error, t("resendError")));
    }
  }

  const emailHint = initialEmail
    ? t("emailHintKnown", { email: initialEmail })
    : t("emailHintUnknown");

  return (
    <>
      <p className="ups-auth-sub">{emailHint}</p>
      <form onSubmit={onSubmit} className="ups-auth-form" noValidate>
        <TextField
          id="verify-email"
          label={t("emailLabel")}
          type="email"
          placeholder={tCommon("emailPlaceholder")}
          dir="ltr"
          autoComplete="email"
          maxLength={254}
          required
          className="ups-otp-input"
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          id="verify-code"
          label={t("codeLabel")}
          inputMode="numeric"
          dir="ltr"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          required
          placeholder={t("codePlaceholder")}
          description={t("codeDescription")}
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
          <p role="alert" className="ups-auth-err-banner">
            {translate(errors.root.message)}
          </p>
        ) : null}
        <Button
          type="submit"
          className="ups-auth-submit"
          pending={isSubmitting || verifyMutation.isPending}
          pendingLabel={t("verifying")}
        >
          {t("verifySubmit")}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="ups-auth-resend"
          onClick={handleResend}
          aria-disabled={cooldown > 0 || resendMutation.isPending || undefined}
          pending={resendMutation.isPending}
          pendingLabel={t("sending")}
        >
          {cooldown > 0 ? t("resendIn", { seconds: cooldown }) : t("resendCode")}
        </Button>
      </form>
      {resendMessage ? (
        <div className="ups-auth-status" data-kind={resendKind} role="status" aria-live="polite">
          {resendMessage}
        </div>
      ) : null}
    </>
  );
}
