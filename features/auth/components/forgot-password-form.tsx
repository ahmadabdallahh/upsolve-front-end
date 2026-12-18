"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { errorMessage } from "@/lib/utils";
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
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");
    setSentMessage(null);
    try {
      const response = await forgotMutation.mutateAsync(toForgotPasswordPayload(values));
      const message = response.message || t("sent");
      setSentMessage(message);
      toast.success(message);
    } catch (error) {
      const message = errorMessage(error, t("error"));
      setError("root", { message });
      toast.error(message);
    }
  });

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
          pending={isSubmitting || forgotMutation.isPending}
          pendingLabel={t("submitting")}
        >
          {t("submit")}
        </Button>
      </form>
      <p className="ups-auth-switch">
        {t("haveToken")}{" "}
        <Link href="/reset-password">{t("resetLink")}</Link>
      </p>
    </>
  );
}
