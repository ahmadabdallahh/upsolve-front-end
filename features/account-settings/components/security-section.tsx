"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { TextField } from "@/components/ui/text-field";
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

function validationMessage(result: { success: boolean; error?: { issues: { message?: string }[] } }): string {
  return result.error?.issues[0]?.message ?? "Check the fields and try again.";
}

export function SecuritySection() {
  return (
    <div className="grid gap-5">
      <ChangePasswordForm />
      <ChangeEmailForm />
      <GoogleAccountsForm />
    </div>
  );
}

function ChangePasswordForm() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [error, setError] = useState<string | null>(null);
  const mutation = useChangePasswordMutation();

  async function handleSubmit() {
    setError(null);
    const parsed = changePasswordFormSchema.safeParse(form);
    if (!parsed.success) {
      setError(validationMessage(parsed));
      return;
    }
    try {
      await mutation.mutateAsync({
        currentPassword: parsed.data.currentPassword || undefined,
        newPassword: parsed.data.newPassword,
      });
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password changed.");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not change your password."));
    }
  }

  return (
    <FormSection title="Password" description="Use 12–72 bytes. Leave the current password blank if you signed in recently with Google.">
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Current password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} />
        <TextField label="New password" type="password" autoComplete="new-password" value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} />
        <TextField label="Confirm password" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} />
      </div>
      {error ? <p role="alert" className="text-xs text-[var(--danger)]">{error}</p> : null}
      <div><Button pending={mutation.isPending} pendingLabel="Saving" onClick={() => void handleSubmit()}>Change password</Button></div>
    </FormSection>
  );
}

function ChangeEmailForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const request = useRequestEmailChangeMutation();
  const confirm = useConfirmEmailChangeMutation();

  async function handleRequest() {
    setError(null);
    const parsed = emailChangeFormSchema.safeParse({ email, password: password || undefined });
    if (!parsed.success) {
      setError(validationMessage(parsed));
      return;
    }
    try {
      const result = await request.mutateAsync(parsed.data);
      toast.success(result.message);
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not request an email change."));
    }
  }

  async function handleConfirm() {
    setError(null);
    const parsed = emailConfirmFormSchema.safeParse({ code, password: password || undefined });
    if (!parsed.success) {
      setError(validationMessage(parsed));
      return;
    }
    try {
      await confirm.mutateAsync(parsed.data);
      setCode("");
      setPassword("");
      toast.success("Email address updated.");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not confirm the email change."));
    }
  }

  return (
    <FormSection title="Email address" description="A 6-digit code is sent to the new address. Enter it below to confirm.">
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="New email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        <TextField label="Current password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} description="Optional after recent sign-in." />
        <TextField label="Confirmation code" inputMode="numeric" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} />
      </div>
      {error ? <p role="alert" className="text-xs text-[var(--danger)]">{error}</p> : null}
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" pending={request.isPending} pendingLabel="Sending" onClick={() => void handleRequest()}>Send code</Button>
        <Button pending={confirm.isPending} pendingLabel="Confirming" disabled={!code} onClick={() => void handleConfirm()}>Confirm email</Button>
      </div>
    </FormSection>
  );
}

function GoogleAccountsForm() {
  const { data, isPending, isError, error, refetch, isFetching } = useGoogleAccountsQuery();
  const [password, setPassword] = useState("");
  const [showUnlink, setShowUnlink] = useState(false);
  const unlink = useUnlinkGoogleMutation();

  async function handleUnlink() {
    const parsed = unlinkGoogleFormSchema.safeParse({ password });
    if (!parsed.success) {
      toast.error(validationMessage(parsed));
      return;
    }
    try {
      await unlink.mutateAsync(parsed.data.password);
      setShowUnlink(false);
      setPassword("");
      toast.success("Google account unlinked.");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not unlink Google."));
    }
  }

  if (isPending) {
    return (
      <FormSection title="Linked accounts" description="Google sign-in can be removed after confirming your password.">
        <div role="status" aria-label="Loading linked accounts"><Skeleton className="h-16 w-full" /></div>
      </FormSection>
    );
  }
  if (isError) {
    return (
      <ErrorState
        title="Could not load linked accounts"
        description={error instanceof Error ? error.message : "Please try again."}
        onRetry={() => void refetch()}
        pending={isFetching}
      />
    );
  }

  const linked = data?.accounts.find((account) => account.provider === "google");

  return (
    <FormSection title="Linked accounts" description="Google sign-in can be removed after confirming your password.">
      {linked ? (
        <div className="grid gap-3 border border-[var(--line-2)] bg-[var(--surface-2)] p-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-2)]">Google · linked {formatTimestamp(linked.linkedAt)}</p>
          {showUnlink ? (
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-52 flex-1"><TextField label="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></div>
              <Button variant="danger" pending={unlink.isPending} pendingLabel="Unlinking" onClick={() => void handleUnlink()}>Confirm unlink</Button>
              <Button variant="ghost" onClick={() => { setShowUnlink(false); setPassword(""); }}>Cancel</Button>
            </div>
          ) : (
            <div><Button variant="secondary" compact onClick={() => setShowUnlink(true)}>Unlink Google</Button></div>
          )}
        </div>
      ) : (
        <p className="text-sm text-[var(--muted)]">No Google account is linked to this profile.</p>
      )}
    </FormSection>
  );
}
