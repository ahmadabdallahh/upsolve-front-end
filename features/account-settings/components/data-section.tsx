"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/utils";
import { exportAccountData } from "../api";
import { useDeactivateMutation, useReactivateMutation } from "../hooks";
import { deactivateFormSchema, reactivateFormSchema } from "../schemas";
import { FormSection } from "./fields";

export function DataSection() {
  return (
    <div className="grid gap-5">
      <ExportForm />
      <DeactivateForm />
      <ReactivateForm />
    </div>
  );
}

function ExportForm() {
  const [pending, setPending] = useState<"json" | "csv" | null>(null);

  async function handleExport(format: "json" | "csv") {
    setPending(format);
    try {
      const blob = await exportAccountData(format);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `upsolve-export.${format}`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded.");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not export your data."));
    } finally {
      setPending(null);
    }
  }

  return (
    <FormSection title="Export your data" description="Download your profile, preferences, and analyses with full report content.">
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" compact pending={pending === "json"} pendingLabel="Preparing" onClick={() => void handleExport("json")}>Download JSON</Button>
        <Button variant="secondary" compact pending={pending === "csv"} pendingLabel="Preparing" onClick={() => void handleExport("csv")}>Download CSV</Button>
      </div>
    </FormSection>
  );
}

function DeactivateForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deactivate = useDeactivateMutation();

  async function handleDeactivate() {
    setError(null);
    const parsed = deactivateFormSchema.safeParse({ password: password || undefined });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your password.");
      return;
    }
    if (!confirmed) {
      setError("Confirm that you want to deactivate your account.");
      return;
    }
    try {
      await deactivate.mutateAsync(parsed.data);
      toast.success("Account deactivated. Sign in to reactivate it.");
      router.replace("/");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not deactivate your account."));
    }
  }

  return (
    <FormSection title="Deactivate account" description="Hides your account and signs out every session. You can reactivate it by signing in again.">
      <div className="grid max-w-md gap-4">
        <TextField label="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} description="Optional after recent sign-in." />
        <label className="flex items-start gap-3 text-sm text-[var(--text-2)]">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 size-4 accent-[var(--accent)]" />
          I understand my sessions will be signed out.
        </label>
        {error ? <p role="alert" className="text-xs text-[var(--danger)]">{error}</p> : null}
        <div><Button variant="danger" pending={deactivate.isPending} pendingLabel="Deactivating" onClick={() => void handleDeactivate()}>Deactivate account</Button></div>
      </div>
    </FormSection>
  );
}

function ReactivateForm() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const reactivate = useReactivateMutation();

  async function handleReactivate() {
    setError(null);
    const parsed = reactivateFormSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your credentials.");
      return;
    }
    try {
      const result = await reactivate.mutateAsync(parsed.data);
      toast.success(result.message);
      router.push("/login");
    } catch (cause) {
      toast.error(errorMessage(cause, "Could not reactivate your account."));
    }
  }

  return (
    <FormSection title="Reactivate an account" description="For a deactivated local account, confirm its email and password to restore it.">
      <div className="grid max-w-md gap-4 sm:grid-cols-2">
        <TextField label="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        <TextField label="Password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
      </div>
      {error ? <p role="alert" className="text-xs text-[var(--danger)]">{error}</p> : null}
      <div><Button variant="secondary" pending={reactivate.isPending} pendingLabel="Reactivating" onClick={() => void handleReactivate()}>Reactivate account</Button></div>
    </FormSection>
  );
}
