import type { Metadata } from "next";
import Link from "next/link";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { SignupForm } from "@/features/auth/components/signup-form";
import "@/features/auth/auth.css";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create an Upsolve account and start turning Codeforces history into coaching.",
};

export default function SignupPage() {
  return (
    <AuthPageShell
      eyebrow="New account"
      title="Start with your next contest."
      description="Create an account, verify your email, and connect your Codeforces profile to build a sharper practice loop."
    >
      <div className="ups-auth-panel">
        <h2>Create your account</h2>
        <p className="ups-auth-sub">Start tracking contests, topics, and streaks.</p>
      </div>
      <SignupForm />
      <p className="ups-auth-switch">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </AuthPageShell>
  );
}
