"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { ApiError } from "@/lib/api/client";
import { useForgotPasswordMutation } from "../hooks";
import {
  forgotPasswordFormSchema,
  toForgotPasswordPayload,
  type ForgotPasswordFormValues,
} from "../schemas";

export function ForgotPasswordForm() {
  const t = useTranslations("AuthExtra.forgotForm");
  const translate = useValidationMessage();
  const forgotMutation = useForgotPasswordMutation();
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");
    setSentMessage(null);
    try {
      await forgotMutation.mutateAsync(toForgotPasswordPayload(values));
      const message = t("sent");
      setSentMessage(message);
      setCooldown(60);
      toast.success(message);
    } catch (error) {
      const retryAfter = error instanceof ApiError ? Number(error.retryAfter) : NaN;
      if (Number.isFinite(retryAfter) && retryAfter > 0) setCooldown(Math.ceil(retryAfter));
      else if (error instanceof ApiError && error.status === 429) setCooldown(60);
      const message =
        error instanceof ApiError && (error.status === 429 || error.code === "RATE_LIMITED")
          ? t("rateLimited")
          : t("error");
      setError("root", { message });
      toast.error(message);
    }
  });

  const email = (useWatch({ control, name: "email" }) ?? "").trim();
  const resetHref = email ? `/reset-password?email=${encodeURIComponent(email)}` : "/reset-password";

  return (
    <>
      {sentMessage ? (
        <div className="ups-auth-status" data-kind="success" role="status" aria-live="polite">
          {sentMessage}
        </div>
      ) : null}
      <form onSubmit={onSubmit} className="mt-5 grid gap-4" noValidate>
        <TextField
          id="forgot-email"
          label={t("emailLabel")}
          type="email"
          placeholder={t("emailPlaceholder")}
          dir="ltr"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          error={errors.email?.message}
          {...register("email")}
        />
        {errors.root?.message ? (
          <p role="alert" className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-[11.5px] leading-5 text-[var(--danger)]">
            {translate(errors.root.message)}
          </p>
        ) : null}
        <Button
          type="submit"
          className="mt-1 w-full"
          disabled={cooldown > 0}
          pending={isSubmitting || forgotMutation.isPending}
          pendingLabel={t("submitting")}
        >
          {cooldown > 0 ? t("retryIn", { seconds: cooldown }) : t("submit")}
        </Button>
      </form>
      <p className="ups-auth-switch">
        {t("haveToken")} <Link href={resetHref}>{t("resetLink")}</Link>
      </p>
    </>
  );
}
