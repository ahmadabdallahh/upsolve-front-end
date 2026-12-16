"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/utils";
import { useResendVerificationMutation, useVerifyEmailMutation } from "../hooks";
import {
  resendVerificationSchema,
  toVerifyEmailPayload,
  verifyEmailFormSchema,
  type VerifyEmailFormValues,
} from "../schemas";

export function VerifyEmailForm({ initialEmail = "" }: { initialEmail?: string }) {
  const router = useRouter();
  const verifyMutation = useVerifyEmailMutation();
  const resendMutation = useResendVerificationMutation();
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<VerifyEmailFormValues>({
    resolver: zodResolver(verifyEmailFormSchema),
    defaultValues: { email: initialEmail, code: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    if (initialEmail) setValue("email", initialEmail);
  }, [initialEmail, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");
    setResendMessage(null);
    try {
      const response = await verifyMutation.mutateAsync(toVerifyEmailPayload(values));
      toast.success(response.message || "Email verified. You can now log in.");
      router.push("/login");
    } catch (error) {
      const message = errorMessage(error, "Could not verify that code. Try again.");
      setError("root", { message });
      toast.error(message);
    }
  });

  async function handleResend() {
    clearErrors("root");
    setResendMessage(null);
    const valid = await trigger("email");
    if (!valid) return;
    const parsed = resendVerificationSchema.safeParse({ email: getValues("email") });
    if (!parsed.success) {
      setError("email", { message: parsed.error.issues[0]?.message ?? "Enter a valid email address." });
      return;
    }
    try {
      const response = await resendMutation.mutateAsync(parsed.data);
      const message = response.message || "If the account needs verification, instructions will be sent.";
      setResendMessage(message);
      toast.success(message);
    } catch (error) {
      const message = errorMessage(error, "Could not resend the code. Try again.");
      setResendMessage(message);
      toast.error(message);
    }
  }

  const emailHint = initialEmail
    ? `If registration can proceed, verification instructions will be sent to ${initialEmail}.`
    : "Enter the email you signed up with and the 6-digit code we sent.";

  return (
    <>
      <p className="ups-auth-sub">{emailHint}</p>
      <form onSubmit={onSubmit} className="mt-5 grid gap-4" noValidate>
        <TextField
          id="verify-email"
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          maxLength={254}
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          id="verify-code"
          label="Verification code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          placeholder="038451"
          description="Exactly six digits."
          error={errors.code?.message}
          {...register("code")}
        />
        {errors.root?.message ? (
          <p role="alert" className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-[11.5px] leading-5 text-[var(--danger)]">
            {errors.root.message}
          </p>
        ) : null}
        <Button
          type="submit"
          className="mt-1 w-full"
          pending={isSubmitting || verifyMutation.isPending}
          pendingLabel="Verifying"
        >
          Verify email
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          onClick={handleResend}
          pending={resendMutation.isPending}
          pendingLabel="Sending"
        >
          Resend code
        </Button>
      </form>
      {resendMessage ? (
        <div className="ups-auth-status" data-kind="success" role="status" aria-live="polite">
          {resendMessage}
        </div>
      ) : null}
    </>
  );
}
