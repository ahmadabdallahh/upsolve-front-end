"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { verifyReactivateTwoFactor } from "../api";
import { reactivateFormSchema } from "@/features/account-settings/schemas";
import { errorMessage } from "@/lib/utils";
import { useReactivateAccountMutation } from "../hooks";
import { PasswordField } from "./password-field";
import { TwoFactorForm } from "./two-factor-form";

export function ReactivateForm({
  defaultEmail = "",
  defaultPassword = "",
  onReactivated,
  onBack,
}: {
  defaultEmail?: string;
  defaultPassword?: string;
  onReactivated: (email: string) => void;
  onBack: () => void;
}) {
  const t = useTranslations("Auth.reactivate");
  const translate = useValidationMessage();
  const reactivate = useReactivateAccountMutation();
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState(defaultPassword);
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<{ email: string; challengeToken: string } | null>(
    null,
  );

  async function handleSubmit() {
    setError(null);
    const parsed = reactivateFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(translate(parsed.error.issues[0]?.message) ?? t("checkCredentials"));
      return;
    }
    try {
      const result = await reactivate.mutateAsync(parsed.data);
      if ("twoFactorRequired" in result) {
        setChallenge({ email: result.email, challengeToken: result.challengeToken });
        return;
      }
      toast.success(t("success"));
      onReactivated(parsed.data.email);
    } catch (cause) {
      const message = errorMessage(cause, t("error"));
      setError(message);
    }
  }

  if (challenge) {
    return (
      <TwoFactorForm
        email={challenge.email}
        challengeToken={challenge.challengeToken}
        verifyCode={verifyReactivateTwoFactor}
        onVerified={() => {
          toast.success(t("success"));
          onReactivated(challenge.email);
        }}
        onBack={() => setChallenge(null)}
      />
    );
  }

  return (
    <div className="mt-5 grid gap-4">
      <div className="grid gap-1">
        <h2 className="text-xl font-extrabold uppercase tracking-[-0.02em]">{t("title")}</h2>
        <p className="ups-auth-sub">{t("description")}</p>
      </div>
      <form
        className="grid gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <TextField
          id="reactivate-email"
          label={t("email")}
          type="email"
          dir="ltr"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <PasswordField
          id="reactivate-password"
          label={t("password")}
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error ? (
          <p
            role="alert"
            className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-label-strong leading-5 text-[var(--danger)]"
          >
            {translate(error)}
          </p>
        ) : null}
        <Button
          type="submit"
          className="w-full"
          pending={reactivate.isPending}
          pendingLabel={t("pending")}
        >
          {t("submit")}
        </Button>
        <Button type="button" variant="secondary" className="w-full" onClick={onBack}>
          {t("backToLogin")}
        </Button>
      </form>
    </div>
  );
}
