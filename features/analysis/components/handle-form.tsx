"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { handleFormSchema, type HandleFormValues } from "../schemas";

interface HandleFormProps {
  disabled: boolean;
  pending: boolean;
  onStart: (handle: string) => void;
}

export function HandleForm({ disabled, pending, onStart }: HandleFormProps) {
  const t = useTranslations("Analysis.handleForm");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<HandleFormValues>({
    resolver: zodResolver(handleFormSchema),
    defaultValues: { codeforcesUsername: "" },
    mode: "onTouched",
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => onStart(values.codeforcesUsername.trim()))}
      className="grid gap-5"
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
          disabled={disabled}
          error={errors.codeforcesUsername?.message}
          {...register("codeforcesUsername")}
        />
        <div className="sm:pt-[25px]">
          <Button
            type="submit"
            pending={pending}
            pendingLabel={t("analyzing")}
            disabled={disabled}
            className="w-full sm:w-auto sm:min-w-40"
          >
            {t("run")}
          </Button>
        </div>
      </div>
    </form>
  );
}
