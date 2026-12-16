"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { useLoginMutation } from "../hooks";
import { emailFromIdentifier, loginFormSchema, toLoginPayload, type LoginFormValues } from "../schemas";
import { PasswordField } from "./password-field";

export function LoginForm({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter();
  const loginMutation = useLoginMutation();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { identifier: "", password: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");
    try {
      const user = await loginMutation.mutateAsync(toLoginPayload(values));
      toast.success(`Welcome back, ${user.username}.`);
      onSuccess?.();
      router.push("/dashboard");
    } catch (error) {
      if (error instanceof ApiError && error.code === "EMAIL_VERIFICATION_REQUIRED") {
        const message = error.message || "Verify your email before logging in.";
        const email = emailFromIdentifier(values.identifier);
        toast.error(message);
        router.push(email ? `/verify-email?email=${encodeURIComponent(email)}` : "/verify-email");
        return;
      }
      const message = errorMessage(error, "Could not log in. Try again.");
      setError("root", { message });
      toast.error(message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="mt-5 grid gap-4" noValidate>
      <TextField
        id="login-identifier"
        label="Username or email"
        placeholder="coder_17 or you@example.com"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={254}
        error={errors.identifier?.message}
        {...register("identifier")}
      />
      <PasswordField
        id="login-password"
        label="Password"
        placeholder="Your password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      {errors.root?.message ? (
        <p role="alert" className="border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-3 py-2 font-mono text-[11.5px] leading-5 text-[var(--danger)]">
          {errors.root.message}
        </p>
      ) : null}
      <Button
        type="submit"
        className="mt-1 w-full"
        pending={isSubmitting || loginMutation.isPending}
        pendingLabel="Logging in"
      >
        Log in
      </Button>
    </form>
  );
}
