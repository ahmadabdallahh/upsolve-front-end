"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { googleLinkUrl } from "@/features/auth/api";
import { getCsrfToken } from "@/lib/api/client";
import { clearOAuthLinkIntent, setOAuthLinkIntent } from "@/features/auth/oauth-callback-status";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import {
  useChangePasswordMutation,
  useConfirmEmailChangeMutation,
  useGoogleAccountsQuery,
  useRequestEmailChangeMutation,
  useUnlinkGoogleMutation,
} from "../hooks";
import {
  changePasswordFormSchema,
  emailChangeFormSchema,
  emailConfirmFormSchema,
  unlinkGoogleFormSchema,
} from "../schemas";
import { FormSection } from "./fields";
import { formatTimestamp } from "../helpers";
import { TwoFactorSection } from "./two-factor-section";

function validationMessage(
  result: { success: boolean; error?: { issues: { message?: string }[] } },
  fallback: string,
): string {
  return result.error?.issues[0]?.message ?? fallback;
}

export function SecuritySection() {
  return (
    <div className="grid gap-5">
      <ChangePasswordForm />
      <TwoFactorSection />
      <ChangeEmailForm />
      <GoogleAccountsForm />
    </div>
  );
}

function ChangePasswordForm() {
  const t = useTranslations("Settings.security");
  const translate = useValidationMessage();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const mutation = useChangePasswordMutation();

  async function handleSubmit() {
    setError(null);
    const parsed = changePasswordFormSchema.safeParse(form);
    if (!parsed.success) {
      setError(
        translate(validationMessage(parsed, t("validationFallback"))) ?? t("validationFallback"),
      );
      return;
    }
    try {
      await mutation.mutateAsync({
        currentPassword: parsed.data.currentPassword || undefined,
        newPassword: parsed.data.newPassword,
      });
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success(t("passwordChanged"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("passwordChangeError")));
    }
  }

  return (
    <FormSection title={t("passwordTitle")} description={t("passwordDescription")}>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          label={t("currentPassword")}
          required
          type="password"
          autoComplete="current-password"
          dir="ltr"
          value={form.currentPassword}
          onChange={(event) => setForm({ ...form, currentPassword: event.target.value })}
        />
        <TextField
          label={t("newPassword")}
          required
          type="password"
          autoComplete="new-password"
          dir="ltr"
          value={form.newPassword}
          onChange={(event) => setForm({ ...form, newPassword: event.target.value })}
        />
        <TextField
          label={t("confirmPassword")}
          required
          type="password"
          autoComplete="new-password"
          dir="ltr"
          value={form.confirmPassword}
          onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
        />
      </div>
      {error ? (
        <p role="alert" className="text-xs text-[var(--danger)]">
          {translate(error)}
        </p>
      ) : null}
      <div>
        <Button
          pending={mutation.isPending}
          pendingLabel={t("saving")}
          disabled={!form.newPassword || !form.confirmPassword}
          onClick={() => void handleSubmit()}
        >
          {t("changePassword")}
        </Button>
      </div>
    </FormSection>
  );
}

function ChangeEmailForm() {
  const t = useTranslations("Settings.security");
  const translate = useValidationMessage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const request = useRequestEmailChangeMutation();
  const confirm = useConfirmEmailChangeMutation();

  async function handleRequest() {
    setError(null);
    const parsed = emailChangeFormSchema.safeParse({ email, password: password || undefined });
    if (!parsed.success) {
      setError(
        translate(validationMessage(parsed, t("validationFallback"))) ?? t("validationFallback"),
      );
      return;
    }
    try {
      await request.mutateAsync(parsed.data);
      toast.success(t("emailChangeRequested"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("emailRequestError")));
    }
  }

  async function handleConfirm() {
    setError(null);
    const parsed = emailConfirmFormSchema.safeParse({ code, password: password || undefined });
    if (!parsed.success) {
      setError(
        translate(validationMessage(parsed, t("validationFallback"))) ?? t("validationFallback"),
      );
      return;
    }
    try {
      await confirm.mutateAsync(parsed.data);
      setCode("");
      setPassword("");
      toast.success(t("emailUpdated"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      toast.error(errorMessage(cause, t("emailConfirmError")));
    }
  }

  return (
    <FormSection title={t("emailTitle")} description={t("emailDescription")}>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          label={t("newEmail")}
          type="email"
          dir="ltr"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          label={t("currentPassword")}
          required
          type="password"
          dir="ltr"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          label={t("confirmationCode")}
          inputMode="numeric"
          dir="ltr"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
      </div>
      {error ? (
        <p role="alert" className="text-xs text-[var(--danger)]">
          {translate(error)}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          pending={request.isPending}
          pendingLabel={t("sending")}
          onClick={() => void handleRequest()}
        >
          {t("sendCode")}
        </Button>
        <Button
          pending={confirm.isPending}
          pendingLabel={t("confirming")}
          disabled={!code}
          onClick={() => void handleConfirm()}
        >
          {t("confirmEmail")}
        </Button>
      </div>
    </FormSection>
  );
}

function GoogleAccountsForm() {
  const t = useTranslations("Settings.security");
  const tGoogle = useTranslations("AuthExtra.google");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  const translate = useValidationMessage();
  const { data, isPending, isError, error, refetch, isFetching } = useGoogleAccountsQuery();
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<unknown>(null);
  useSessionExpiredRedirect(authError);
  const [showUnlink, setShowUnlink] = useState(false);
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const unlink = useUnlinkGoogleMutation();

  async function handleLinkGoogle() {
    setLinkError(null);
    try {
      setLinking(true);
      setOAuthLinkIntent();
      const csrfToken = await getCsrfToken();
      window.location.assign(googleLinkUrl(csrfToken));
    } catch {
      setLinking(false);
      clearOAuthLinkIntent();
      const message = tGoogle("linkError");
      setLinkError(message);
      toast.error(message);
    }
  }

  async function handleUnlink() {
    const parsed = unlinkGoogleFormSchema.safeParse({ password });
    if (!parsed.success) {
      toast.error(
        translate(validationMessage(parsed, t("validationFallback"))) ?? t("validationFallback"),
      );
      return;
    }
    try {
      await unlink.mutateAsync(parsed.data.password);
      setShowUnlink(false);
      setPassword("");
      toast.success(t("googleUnlinked"));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) setAuthError(cause);
      const code = cause instanceof ApiError ? cause.code : undefined;
      toast.error(
        code === "LOCAL_PASSWORD_REQUIRED"
          ? t("localPasswordRequired")
          : errorMessage(cause, t("googleUnlinkError")),
      );
    }
  }

  if (isPending || (isError && sessionExpired))
    return (
      <FormSection title={t("linkedTitle")} description={t("linkedDescription")}>
        <div role="status" aria-label={t("loadingLinked")}>
          <Skeleton className="h-16 w-full" />
        </div>
      </FormSection>
    );
  if (isError)
    return (
      <ErrorState
        headingLevel={3}
        title={t("loadLinkedError")}
        description={errorMessage(error, tCommon("pleaseTryAgain"))}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );

  const linked = data?.accounts.find((account) => account.provider === "google");

  return (
    <FormSection title={t("linkedTitle")} description={t("linkedDescription")}>
      {linked ? (
        <div className="grid gap-3 border border-[var(--line-2)] bg-[var(--surface-2)] p-3">
          <p className="font-mono text-label-strong uppercase tracking-[0.06em] text-[var(--text-2)]">
            {t("linkedAt", { time: formatTimestamp(linked.linkedAt, locale) })}
          </p>
          {showUnlink ? (
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-52 flex-1">
                <TextField
                  label={t("password")}
                  type="password"
                  dir="ltr"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              <Button
                variant="danger"
                pending={unlink.isPending}
                pendingLabel={t("unlinking")}
                onClick={() => void handleUnlink()}
              >
                {t("confirmUnlink")}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setShowUnlink(false);
                  setPassword("");
                }}
              >
                {t("cancel")}
              </Button>
            </div>
          ) : (
            <div>
              <Button variant="secondary" compact onClick={() => setShowUnlink(true)}>
                {t("unlinkGoogle")}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-3">
          <p className="text-sm text-[var(--muted)]">{t("noGoogle")}</p>
          <div>
            <Button
              variant="secondary"
              compact
              pending={linking}
              pendingLabel={tGoogle("linking")}
              onClick={handleLinkGoogle}
            >
              {tGoogle("linkGoogle")}
            </Button>
          </div>
          {linkError ? (
            <p role="alert" className="text-xs text-[var(--danger)]">
              {linkError}
            </p>
          ) : null}
        </div>
      )}
    </FormSection>
  );
}
