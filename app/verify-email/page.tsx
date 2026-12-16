import type { Metadata } from "next";
import Link from "next/link";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";
import "@/features/auth/auth.css";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Confirm your Upsolve email address with the 6-digit verification code.",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] : params.email;

  return (
    <AuthPageShell
      eyebrow="Email verification"
      title="One code, then your loop."
      description="Confirm your email address to unlock login. You can resend the code if it did not arrive."
    >
      <div className="ups-auth-panel">
        <h2>Verify your email</h2>
      </div>
      <VerifyEmailForm initialEmail={email ?? ""} />
      <p className="ups-auth-switch">
        Already verified? <Link href="/login">Log in</Link>
      </p>
    </AuthPageShell>
  );
}
