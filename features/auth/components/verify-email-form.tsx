"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { useResendVerificationMutation, useVerifyEmailMutation } from "../hooks";
import {
  resendVerificationSchema,
  toVerifyEmailPayload,
  verifyEmailFormSchema,
  type VerifyEmailFormValues,
} from "../schemas";

const RESEND_COOLDOWN_SECONDS = 60;

export function VerifyEmailForm({ initialEmail = "" }: { initialEmail?: string }) {
  const verifyMutation = useVerifyEmailMutation();
  const resendMutation = useResendVerificationMutation();
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendKind, setResendKind] = useState<"success" | "error">("success");
  const [verified, setVerified] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const loginRef = useRef<HTMLAnchorElement>(null);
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

  useEffect(() => {
    if (verified) loginRef.current?.focus();
  }, [verified]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");
    setResendMessage(null);
    try {
      const response = await verifyMutation.mutateAsync(toVerifyEmailPayload(values));
      setVerified(true);
      toast.success(response.message || "Email verified. You can now log in.");
    } catch (error) {
      const message = errorMessage(error, "Could not verify that code. Try again.");
      setError("root", { message });
      toast.error(message);
    }
  });

  async function handleResend() {
    if (cooldown > 0) return;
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
      setResendKind("success");
      setResendMessage(message);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(message);
    } catch (error) {
      const message = errorMessage(error, "Could not resend the code. Try again.");
      const retryAfter = error instanceof ApiError ? Number(error.retryAfter) : NaN;
      if (Number.isFinite(retryAfter) && retryAfter > 0) setCooldown(Math.ceil(retryAfter));
      setResendKind("error");
      setResendMessage(message);
      toast.error(message);
    }
  }

  const emailHint = initialEmail
    ? `If registration can proceed, verification instructions will be sent to ${initialEmail}.`
    : "Enter the email you signed up with and the 6-digit code we sent.";

  if (verified) {
    return (
      <div className="ups-otp-success">
        <p className="ups-auth-sub" role="status" aria-live="polite">
          Email verified. You can now log in.
        </p>
        <Link ref={loginRef} href="/login" className="ups-auth-submit ups-auth-link">
          Log in
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="ups-auth-sub">{emailHint}</p>
      <form onSubmit={onSubmit} className="ups-auth-form" noValidate>
        <TextField
          id="verify-email"
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          maxLength={254}
          required
          className="ups-otp-input"
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          id="verify-code"
          label="Verification code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          required
          maxLength={6}
          placeholder="038451"
          description="Exactly six digits."
          className="ups-otp-input ups-otp-code"
          error={errors.code?.message}
          {...register("code")}
        />
        {errors.root?.message ? (
          <p role="alert" className="ups-auth-err-banner">
            {errors.root.message}
          </p>
        ) : null}
        <Button
          type="submit"
          className="ups-auth-submit"
          pending={isSubmitting || verifyMutation.isPending}
          pendingLabel="Verifying"
        >
          Verify email
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="ups-auth-resend"
          onClick={handleResend}
          disabled={cooldown > 0}
          pending={resendMutation.isPending}
          pendingLabel="Sending"
        >
          {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
        </Button>
      </form>
      {resendMessage ? (
        <div className="ups-auth-status" data-kind={resendKind} role="status" aria-live="polite">
          {resendMessage}
        </div>
      ) : null}
    </>
  );
}
