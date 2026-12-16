import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";
import "@/features/auth/auth.css";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Confirm your Upsolve email address with the 6-digit verification code.",
};

type VerifySearchParams = Promise<{ email?: string | string[] | undefined }>;

async function VerifyEmailField({ searchParams }: { searchParams: VerifySearchParams }) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] : params.email;
  return <VerifyEmailForm initialEmail={email ?? ""} />;
}

export default function VerifyEmailPage({ searchParams }: { searchParams: VerifySearchParams }) {
  return (
    <AuthPageShell
      eyebrow="Email verification"
      title="One code, then your loop."
      description="Confirm your email address to unlock login. You can resend the code if it did not arrive."
    >
      <div className="ups-auth-panel">
        <h2>Verify your email</h2>
      </div>
      <Suspense
        fallback={
          <div className="ups-auth-form" role="status" aria-label="Loading verification form">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        }
      >
        <VerifyEmailField searchParams={searchParams} />
      </Suspense>
      <p className="ups-auth-switch">
        Already verified? <Link href="/login">Log in</Link>
      </p>
    </AuthPageShell>
  );
}
