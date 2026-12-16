"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/utils";
import { useSignupMutation } from "../hooks";
import { signupFormSchema, toSignupPayload, type SignupFormValues } from "../schemas";
import { PasswordField } from "./password-field";

export function SignupForm({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter();
  const signupMutation = useSignupMutation();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupFormSchema),
    defaultValues: { username: "", email: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");
    try {
      const payload = toSignupPayload(values);
      const response = await signupMutation.mutateAsync(payload);
      toast.success(response.message || "If registration can proceed, verification instructions will be sent.");
      onSuccess?.();
      router.push(`/verify-email?email=${encodeURIComponent(payload.email)}`);
    } catch (error) {
      const message = errorMessage(error, "Could not create your account. Try again.");
      setError("root", { message });
      toast.error(message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="mt-5 grid gap-4" noValidate>
      <TextField
        id="signup-username"
        label="Username"
        placeholder="coder_17"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        minLength={3}
        maxLength={32}
        description="3–32 letters, digits, or underscores."
        error={errors.username?.message}
        {...register("username")}
      />
      <TextField
        id="signup-email"
        label="Email"
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
        maxLength={254}
        error={errors.email?.message}
        {...register("email")}
      />
      <PasswordField
        id="signup-password"
        label="Password"
        placeholder="12–72 UTF-8 bytes"
        autoComplete="new-password"
        description="12–72 UTF-8 bytes."
        error={errors.password?.message}
        {...register("password")}
      />
      <PasswordField
        id="signup-confirm-password"
        label="Confirm password"
        placeholder="Repeat password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      {errors.root?.message ? (
        <p role="alert" className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-[11.5px] leading-5 text-[var(--danger)]">
          {errors.root.message}
        </p>
      ) : null}
      <Button
        type="submit"
        className="mt-1 w-full"
        pending={isSubmitting || signupMutation.isPending}
        pendingLabel="Creating account"
      >
        Create account
      </Button>
    </form>
  );
}
