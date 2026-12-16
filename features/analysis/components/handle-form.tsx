"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
          label="Codeforces handle"
          placeholder="tourist"
          description="3–24 letters, numbers, underscores, or hyphens."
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
            pendingLabel="Analyzing"
            disabled={disabled}
            className="w-full sm:w-auto sm:min-w-40"
          >
            Run analysis
          </Button>
        </div>
      </div>
    </form>
  );
}
