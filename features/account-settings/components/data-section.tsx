"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSessionQuery } from "@/features/auth/hooks";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { errorMessage } from "@/lib/utils";
import { downloadBlob } from "@/features/rbac/helpers";
import { exportAccountData } from "../api";
import { useDeactivateMutation, useDeleteMutation } from "../hooks";
import { deactivateFormSchema } from "../schemas";
import { FormSection } from "./fields";

export function DataSection() {
  return (
    <div className="grid gap-5">
      <ExportForm />
      <DeactivateForm />
      <DeleteForm />
    </div>
  );
}

function ExportForm() {
  const t = useTranslations("Settings.data");
  const { data: session } = useSessionQuery();
  const [pending, setPending] = useState<"json" | "csv" | null>(null);
  const [password, setPassword] = useState("");
  const requiresPassword = session?.hasLocalPassword !== false;

  async function handleExport(format: "json" | "csv") {
    setPending(format);
    try {
      const blob = await exportAccountData(format, password);
      downloadBlob(blob, `upsolve-export.${format}`);
      setPassword("");
      toast.success(t("exportDownloaded"));
    } catch (cause) {
      toast.error(errorMessage(cause, t("exportError")));
    } finally {
      setPending(null);
    }
  }

  return (
    <FormSection title={t("exportTitle")} description={t("exportDescription")}>
      <div className="grid max-w-md gap-4">
        <TextField
          label={t("password")}
          type="password"
          autoComplete="current-password"
          dir="ltr"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <p className="text-xs leading-5 text-[var(--text-2)]">{t("exportPasswordHint")}</p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            compact
            disabled={pending !== null || (requiresPassword && !password.trim())}
            pending={pending === "json"}
            pendingLabel={t("preparing")}
            onClick={() => void handleExport("json")}
          >
            {t("downloadJson")}
          </Button>
          <Button
            variant="secondary"
            compact
            disabled={pending !== null || (requiresPassword && !password.trim())}
            pending={pending === "csv"}
            pendingLabel={t("preparing")}
            onClick={() => void handleExport("csv")}
          >
            {t("downloadCsv")}
          </Button>
        </div>
      </div>
    </FormSection>
  );
}

function DeactivateForm() {
  const t = useTranslations("Settings.data");
  const { data: session } = useSessionQuery();
  const requiresPassword = session?.hasLocalPassword !== false;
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
        <TextField
          label={t("password")}
          type="password"
          autoComplete="current-password"
          dir="ltr"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <label className="flex min-h-control items-start gap-3 text-sm text-[var(--text-2)]">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-1 size-5 accent-[var(--accent)]"
          />
          {t("understand")}
        </label>
        {error ? (
          <p role="alert" className="text-xs text-[var(--danger)]">
            {translate(error)}
          </p>
        ) : null}
        <div>
          <Button
            variant="danger"
            pending={deactivate.isPending}
            pendingLabel={t("deactivating")}
            disabled={!confirmed || (requiresPassword && !password.trim())}
            onClick={() => void handleDeactivate()}
          >
            {t("deactivate")}
          </Button>
        </div>
      </div>
    </FormSection>
  );
}

function DeleteForm() {
  const t = useTranslations("Settings.data");
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const remove = useDeleteMutation();

  async function handleDelete() {
    setError(null);
    if (!password) {
      setError(t("deletePasswordRequired"));
      return;
    }
    if (confirmation.trim().toUpperCase() !== "DELETE") {
      setError(t("deleteConfirmRequired"));
      return;
    }
    try {
      await remove.mutateAsync({ password });
      toast.success(t("deleted"));
      router.replace("/");
    } catch (cause) {
      toast.error(errorMessage(cause, t("deleteError")));
    }
  }

  return (
    <FormSection title={t("deleteTitle")} description={t("deleteDescription")}>
      <div className="grid max-w-md gap-4">
        <p className="border border-[var(--warn)] p-3 text-xs leading-5 text-[var(--text-2)]">
          {t("deleteExportPrompt")}
        </p>
        <TextField
          label={t("password")}
          type="password"
          autoComplete="current-password"
          dir="ltr"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          label={t("deleteTypeLabel")}
          placeholder="DELETE"
          dir="ltr"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
        />
        {error ? (
          <p role="alert" className="text-xs text-[var(--danger)]">
            {error}
          </p>
        ) : null}
        <div>
          <Button
            variant="danger"
            pending={remove.isPending}
            pendingLabel={t("deleting")}
            disabled={!password.trim() || confirmation.trim().toUpperCase() !== "DELETE"}
            onClick={() => void handleDelete()}
          >
            {t("deleteAccount")}
          </Button>
        </div>
      </div>
    </FormSection>
  );
}
