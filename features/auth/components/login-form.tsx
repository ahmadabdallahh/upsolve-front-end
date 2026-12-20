"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import type { User } from "@/lib/api/contracts";
import { ApiError } from "@/lib/api/client";
import { safeNextPath, verifyEmailPath } from "@/lib/return-to";
import { errorMessage } from "@/lib/utils";
import { useLoginMutation, usePostLoginRoute } from "../hooks";
import {
  emailFromIdentifier,
  loginFormSchema,
  toLoginPayload,
  type LoginFormValues,
} from "../schemas";
import { GoogleButton } from "./google-button";
import { PasswordField } from "./password-field";
import { ReactivateForm } from "./reactivate-form";
import { TwoFactorForm } from "./two-factor-form";

interface Challenge {
  email: string;
  challengeToken: string;
}

export function LoginForm({
  onSuccess,
  initialIdentifier = "",
  initialNext,
  initialReason,
  initialVerified = false,
}: {
  onSuccess?: () => void;
  initialIdentifier?: string;
  initialNext?: string;
  initialReason?: string;
  initialVerified?: boolean;
}) {
  const t = useTranslations("Auth.loginForm");
  const tForgot = useTranslations("AuthPagesExtra.forgotPassword");
  const translate = useValidationMessage();
  const router = useRouter();
  const loginMutation = useLoginMutation();
  const resolveLanding = usePostLoginRoute();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [deactivated, setDeactivated] = useState<{ email: string; password: string } | null>(null);
  const hadChallengeRef = useRef(false);
  const next = safeNextPath(initialNext);
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { identifier: initialIdentifier, password: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    if (initialIdentifier) setValue("identifier", initialIdentifier);
  }, [initialIdentifier, setValue]);

  useEffect(() => {
    if (challenge) {
      hadChallengeRef.current = true;
    } else if (hadChallengeRef.current) {
      hadChallengeRef.current = false;
      document.getElementById("login-identifier")?.focus();
    }
  }, [challenge]);

  async function handleSignedIn(user: User) {
    toast.success(t("welcomeBack", { username: user.username }));
    onSuccess?.();
    // Always resolve preferences before navigation (even with `next`) so theme/language match the account.
    const landing = await resolveLanding();
    router.push(next ?? landing);
  }

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");
    try {
      const result = await loginMutation.mutateAsync(toLoginPayload(values));
      if ("twoFactorRequired" in result) {
        setChallenge({ email: result.email, challengeToken: result.challengeToken });
        return;
      }
      void handleSignedIn(result.user);
    } catch (error) {
      if (error instanceof ApiError && error.code === "ACCOUNT_DEACTIVATED") {
        const email = values.identifier.includes("@") ? values.identifier.trim() : "";
        setDeactivated({ email, password: values.password });
        return;
      }
      if (error instanceof ApiError && error.code === "EMAIL_VERIFICATION_REQUIRED") {
        const email = emailFromIdentifier(values.identifier);
        router.push(verifyEmailPath(email, next));
        return;
      }
      setError("root", { message: errorMessage(error, t("couldNotLogin")) });
    }
  });

  if (challenge) {
    return (
      <TwoFactorForm
        email={challenge.email}
        challengeToken={challenge.challengeToken}
        onVerified={handleSignedIn}
        onBack={() => setChallenge(null)}
      />
    );
  }

  if (deactivated) {
    return (
      <ReactivateForm
        defaultEmail={deactivated.email}
        defaultPassword={deactivated.password}
        onBack={() => setDeactivated(null)}
        onReactivated={(email) => {
          setDeactivated(null);
          if (email) setValue("identifier", email);
          setValue("password", "");
        }}
      />
    );
  }

  const notice = initialVerified
    ? t("verifiedNotice")
    : initialReason === "expired"
      ? t("sessionExpiredNotice")
      : initialReason === "required"
        ? t("loginRequiredNotice")
        : null;

  return (
    <>
      {notice ? (
        <p
          role="status"
          className="ups-auth-status mb-4"
          data-kind={initialVerified ? "success" : undefined}
        >
          {notice}
        </p>
      ) : null}
      <form onSubmit={onSubmit} className="mt-5 grid gap-4" noValidate>
        <TextField
          id="login-identifier"
          label={t("identifierLabel")}
          placeholder={t("identifierPlaceholder")}
          dir="ltr"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          required
          error={errors.identifier?.message}
          {...register("identifier")}
        />
        <PasswordField
          id="login-password"
          label={t("passwordLabel")}
          placeholder={t("passwordPlaceholder")}
          autoComplete="current-password"
          required
          error={errors.password?.message}
          {...register("password")}
        />
        <div className="-mt-2 flex justify-end">
          <Link
            href="/forgot-password"
            className="font-mono text-label font-semibold uppercase tracking-[0.06em] text-[var(--accent)] hover:underline hover:underline-offset-4"
          >
            {tForgot("panelTitle")}
          </Link>
        </div>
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
          className="mt-1 w-full"
          pending={isSubmitting || loginMutation.isPending}
          pendingLabel={t("loggingIn")}
        >
          {t("submit")}
        </Button>
        <GoogleButton disabled={isSubmitting || loginMutation.isPending} returnTo={next} />
      </form>
    </>
  );
}
