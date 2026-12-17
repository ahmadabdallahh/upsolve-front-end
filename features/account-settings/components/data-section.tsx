"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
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
  const t = useTranslations("Settings.data");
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
      toast.success(t("exportDownloaded"));
    } catch (cause) {
      toast.error(errorMessage(cause, t("exportError")));
    } finally {
      setPending(null);
    }
  }

  return (
    <FormSection title={t("exportTitle")} description={t("exportDescription")}>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" compact pending={pending === "json"} pendingLabel={t("preparing")} onClick={() => void handleExport("json")}>{t("downloadJson")}</Button>
        <Button variant="secondary" compact pending={pending === "csv"} pendingLabel={t("preparing")} onClick={() => void handleExport("csv")}>{t("downloadCsv")}</Button>
      </div>
    </FormSection>
  );
}

function DeactivateForm() {
  const t = useTranslations("Settings.data");
  const translate = useValidationMessage();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deactivate = useDeactivateMutation();

  async function handleDeactivate() {
    setError(null);
    const parsed = deactivateFormSchema.safeParse({ password: password || undefined });
    if (!parsed.success) {
      setError(translate(parsed.error.issues[0]?.message) ?? t("checkPassword"));
      return;
    }
    if (!confirmed) {
      setError(t("confirmDeactivate"));
      return;
    }
    try {
      await deactivate.mutateAsync(parsed.data);
      toast.success(t("deactivated"));
      router.replace("/");
    } catch (cause) {
      toast.error(errorMessage(cause, t("deactivateError")));
    }
  }

  return (
    <FormSection title={t("deactivateTitle")} description={t("deactivateDescription")}>
      <div className="grid max-w-md gap-4">
        <TextField label={t("password")} type="password" dir="ltr" value={password} onChange={(event) => setPassword(event.target.value)}  />
        <label className="flex items-start gap-3 text-sm text-[var(--text-2)]">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 size-4 accent-[var(--accent)]" />
          {t("understand")}
        </label>
        {error ? <p role="alert" className="text-xs text-[var(--danger)]">{translate(error)}</p> : null}
        <div><Button variant="danger" pending={deactivate.isPending} pendingLabel={t("deactivating")} onClick={() => void handleDeactivate()}>{t("deactivate")}</Button></div>
      </div>
    </FormSection>
  );
}

function ReactivateForm() {
  const t = useTranslations("Settings.data");
  const translate = useValidationMessage();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const reactivate = useReactivateMutation();

  async function handleReactivate() {
    setError(null);
    const parsed = reactivateFormSchema.safeParse(form);
    if (!parsed.success) {
      setError(translate(parsed.error.issues[0]?.message) ?? t("checkCredentials"));
      return;
    }
    try {
      const result = await reactivate.mutateAsync(parsed.data);
      toast.success(result.message);
      router.push("/login");
    } catch (cause) {
      toast.error(errorMessage(cause, t("reactivateError")));
    }
  }

  return (
    <FormSection title={t("reactivateTitle")} description={t("reactivateDescription")}>
      <div className="grid max-w-md gap-4 sm:grid-cols-2">
        <TextField label={t("email")} type="email" dir="ltr" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        <TextField label={t("password")} type="password" dir="ltr" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
      </div>
      {error ? <p role="alert" className="text-xs text-[var(--danger)]">{translate(error)}</p> : null}
      <div><Button variant="secondary" pending={reactivate.isPending} pendingLabel={t("reactivating")} onClick={() => void handleReactivate()}>{t("reactivate")}</Button></div>
    </FormSection>
  );
}
