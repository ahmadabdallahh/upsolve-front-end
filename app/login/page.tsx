import type { Metadata } from "next";
import Link from "next/link";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import "@/features/auth/auth.css";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to Upsolve to review your Codeforces analyses and training loop.",
};

export default function LoginPage() {
  return (
    <AuthPageShell
      eyebrow="Welcome back"
      title="Pick up your training loop."
      description="Log in to review analyses, see your topic strengths, and turn practice history into a clear next step."
    >
      <div className="ups-auth-panel">
        <h2>Log in</h2>
        <p className="ups-auth-sub">Use your username or email and password.</p>
      </div>
      <LoginForm />
      <p className="ups-auth-switch">
        New here? <Link href="/signup">Create an account</Link>
      </p>
    </AuthPageShell>
  );
}
