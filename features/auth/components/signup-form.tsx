"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LegalLinks } from "@/components/legal-links";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { errorMessage } from "@/lib/utils";
import { track } from "@/lib/analytics";
import { useSignupMutation } from "../hooks";
import { signupFormSchema, toSignupPayload, type SignupFormValues } from "../schemas";
import { PasswordField } from "./password-field";
import { GoogleButton } from "./google-button";

export function SignupForm({ onSuccess }: { onSuccess?: () => void }) {
  const t = useTranslations("Auth.signupForm");
  const tCommon = useTranslations("Common");
  const translate = useValidationMessage();
  const router = useRouter();
  const signupMutation = useSignupMutation();
  const tExtra = useTranslations("Auth.signupForm");
  const [codeforcesHandle, setCodeforcesHandle] = useState("");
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
    track("signup_started");
    try {
      const payload = toSignupPayload(values);
      await signupMutation.mutateAsync(payload);
      track("signup_submitted");
      const handle = codeforcesHandle.trim();
      if (handle) window.sessionStorage.setItem("upsolve:pending-handle", handle);
      toast.success(t("success"));
      onSuccess?.();
      router.push(`/verify-email?email=${encodeURIComponent(payload.email)}`);
    } catch (error) {
      setError("root", { message: errorMessage(error, t("couldNotCreate")) });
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
        required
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
        required
        maxLength={254}
        error={errors.email?.message}
        {...register("email")}
      />
      <PasswordField
        id="signup-password"
        label={t("passwordLabel")}
        placeholder={t("passwordPlaceholder")}
        autoComplete="new-password"
        required
        description={t("passwordDescription")}
        error={errors.password?.message}
        {...register("password")}
      />
      <PasswordField
        id="signup-confirm-password"
        label={t("confirmLabel")}
        placeholder={t("confirmPlaceholder")}
        autoComplete="new-password"
        required
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <TextField
        id="signup-codeforces-handle"
        label={tExtra("handleLabel")}
        placeholder={tExtra("handlePlaceholder")}
        dir="ltr"
        autoComplete="off"
        value={codeforcesHandle}
        onChange={(event) => setCodeforcesHandle(event.target.value)}
        description={tExtra("handleDescription")}
      />
      {errors.root?.message ? (
        <p
          role="alert"
          className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-label-strong leading-5 text-[var(--danger)]"
        >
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
      <LegalLinks />
    </form>
  );
}
