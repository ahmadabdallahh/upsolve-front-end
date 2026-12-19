"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { stripQueryParams } from "@/lib/url";
import { useResetPasswordMutation } from "../hooks";
import {
  resetPasswordFormSchema,
  toResetPasswordPayload,
  type ResetPasswordFormValues,
} from "../schemas";
import { PasswordField } from "./password-field";

export function ResetPasswordForm({
  initialEmail = "",
  initialToken = "",
}: {
  initialEmail?: string;
  initialToken?: string;
}) {
  const t = useTranslations("AuthExtra.resetForm");
  const tForgot = useTranslations("AuthExtra.forgotForm");
  const tPage = useTranslations("AuthPagesExtra.resetPassword");
  const translate = useValidationMessage();
  const router = useRouter();
  const resetMutation = useResetPasswordMutation();
  const [done, setDone] = useState(false);

  useEffect(() => {
    stripQueryParams(["email", "token"]);
  }, []);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { email: initialEmail, token: initialToken, newPassword: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");
    try {
      await resetMutation.mutateAsync(toResetPasswordPayload(values));
      setDone(true);
      toast.success(t("success"));
      router.replace("/login");
    } catch (error) {
      if (error instanceof ApiError && error.code === "INVALID_RESET_TOKEN") {
        const message = t("invalidToken");
        setError("root", { message });
        toast.error(message);
        return;
      }
      const message = errorMessage(error, t("error"));
      setError("root", { message });
      toast.error(message);
    }
  });

  if (done) {
    return (
      <div className="grid gap-4">
        <div className="ups-auth-status" data-kind="success" role="status" aria-live="polite">
          {t("success")}
        </div>
        <Link href="/login" className="ups-auth-submit ups-auth-link">
          {tPage("switchLink")}
        </Link>
      </div>
    );
  }

  const tokenError = translate(errors.token?.message);

  return (
    <form onSubmit={onSubmit} className="mt-5 grid gap-4" noValidate>
      <TextField
        id="reset-email"
        label={tForgot("emailLabel")}
        type="email"
        placeholder={tForgot("emailPlaceholder")}
        dir="ltr"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={254}
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        id="reset-token"
        label={t("tokenLabel")}
        placeholder={t("tokenPlaceholder")}
        description={t("tokenDescription")}
        dir="ltr"
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        error={tokenError}
        {...register("token")}
      />
      <PasswordField
        id="reset-new-password"
        label={t("newPasswordLabel")}
        placeholder={t("newPasswordPlaceholder")}
        description={t("newPasswordDescription")}
        autoComplete="new-password"
        error={errors.newPassword?.message}
        {...register("newPassword")}
      />
      <PasswordField
        id="reset-confirm-password"
        label={t("confirmLabel")}
        placeholder={t("confirmPlaceholder")}
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      {errors.root?.message ? (
        <p role="alert" className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-[11.5px] leading-5 text-[var(--danger)]">
          {translate(errors.root.message)}
        </p>
      ) : null}
      <Button
        type="submit"
        className="mt-1 w-full"
        pending={isSubmitting || resetMutation.isPending}
        pendingLabel={t("submitting")}
      >
        {t("submit")}
      </Button>
    </form>
  );
}
