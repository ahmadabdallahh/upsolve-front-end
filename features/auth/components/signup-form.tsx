"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { errorMessage } from "@/lib/utils";
import { useSignupMutation } from "../hooks";
import { signupFormSchema, toSignupPayload, type SignupFormValues } from "../schemas";
import { PasswordField } from "./password-field";
import { GoogleButton } from "./google-button";

export function SignupForm({ onSuccess }: { onSuccess?: () => void }) {
  const t = useTranslations("Auth.signupForm");
  const tCommon = useTranslations("Common");
  const tForgot = useTranslations("AuthPagesExtra.forgotPassword");
  const translate = useValidationMessage();
  const router = useRouter();
  const signupMutation = useSignupMutation();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupFormSchema),
    defaultValues: { username: "", email: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");
    try {
      const payload = toSignupPayload(values);
      const response = await signupMutation.mutateAsync(payload);
      toast.success(response.message || t("success"));
      onSuccess?.();
      router.push(`/verify-email?email=${encodeURIComponent(payload.email)}`);
    } catch (error) {
      const message = errorMessage(error, t("couldNotCreate"));
      setError("root", { message });
      toast.error(message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="mt-5 grid gap-4" noValidate>
      <TextField
        id="signup-username"
        label={t("usernameLabel")}
        placeholder={t("usernamePlaceholder")}
        dir="ltr"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        minLength={3}
        maxLength={32}
        description={t("usernameDescription")}
        error={errors.username?.message}
        {...register("username")}
      />
      <TextField
        id="signup-email"
        label={t("emailLabel")}
        type="email"
        placeholder={tCommon("emailPlaceholder")}
        dir="ltr"
        autoComplete="email"
        maxLength={254}
        error={errors.email?.message}
        {...register("email")}
      />
      <PasswordField
        id="signup-password"
        label={t("passwordLabel")}
        placeholder={t("passwordPlaceholder")}
        autoComplete="new-password"
        description={t("passwordDescription")}
        error={errors.password?.message}
        {...register("password")}
      />
      <PasswordField
        id="signup-confirm-password"
        label={t("confirmLabel")}
        placeholder={t("confirmPlaceholder")}
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <div className="-mt-2 flex justify-end">
        <Link
          href="/forgot-password"
          className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] hover:underline hover:underline-offset-4"
        >
          {tForgot("panelTitle")}
        </Link>
      </div>
      {errors.root?.message ? (
        <p role="alert" className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-[11.5px] leading-5 text-[var(--danger)]">
          {translate(errors.root.message)}
        </p>
      ) : null}
      <Button
        type="submit"
        className="mt-1 w-full"
        pending={isSubmitting || signupMutation.isPending}
        pendingLabel={t("creating")}
      >
        {t("submit")}
      </Button>
      <GoogleButton disabled={isSubmitting || signupMutation.isPending} />
    </form>
  );
}
