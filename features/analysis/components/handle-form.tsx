"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { handleFormSchema, type HandleFormValues } from "../schemas";

interface HandleFormProps {
  defaultHandle?: string;
  savedHandle?: string;
  disabled: boolean;
  submitDisabled?: boolean;
  disabledReason?: string | null;
  pending: boolean;
  onStart: (handle: string) => void;
}

export function HandleForm({
  defaultHandle = "",
  savedHandle = "",
  disabled,
  submitDisabled = false,
  disabledReason,
  pending,
  onStart,
}: HandleFormProps) {
  const t = useTranslations("Analysis.handleForm");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<HandleFormValues>({
    resolver: zodResolver(handleFormSchema),
    defaultValues: { codeforcesUsername: defaultHandle },
    mode: "onTouched",
  });
  const value = watch("codeforcesUsername").trim();
  const scouting =
    Boolean(savedHandle && value) && value.toLowerCase() !== savedHandle.toLowerCase();

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => onStart(values.codeforcesUsername.trim()))}
      className="grid gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <TextField
          label={t("label")}
          placeholder={t("placeholder")}
          description={t("description")}
          dir="ltr"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={24}
          disabled={disabled}
          error={errors.codeforcesUsername?.message}
          {...register("codeforcesUsername")}
        />
        <div className="grid gap-1 sm:pt-[25px]">
          <Button
            type="submit"
            pending={pending}
            pendingLabel={t("analyzing")}
            disabled={disabled || submitDisabled}
            className="w-full sm:w-auto sm:min-w-40"
          >
            {t("run")}
          </Button>
          {disabledReason ? (
            <p className="max-w-48 text-xs leading-4 text-[var(--muted)]">{disabledReason}</p>
          ) : null}
        </div>
      </div>
      {scouting ? (
        <p className="border border-[var(--line-2)] bg-[var(--surface-2)] p-2 font-mono text-label uppercase tracking-[0.08em] text-[var(--warn)]">
          {t("scoutingNote", { handle: savedHandle })}
        </p>
      ) : null}
    </form>
  );
}
