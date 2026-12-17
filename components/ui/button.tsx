import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export function buttonStyles({
  variant = "primary",
  compact = false,
  className,
}: {
  variant?: ButtonVariant;
  compact?: boolean;
  className?: string;
} = {}) {
  const variants: Record<ButtonVariant, string> = {
    primary: "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)] hover:shadow-[4px_4px_0_var(--text)]",
    secondary: "bg-[var(--surface)] text-[var(--text)] border-[var(--line-2)] hover:shadow-[4px_4px_0_var(--accent)]",
    ghost: "bg-transparent text-[var(--text)] border-transparent hover:bg-[var(--surface-2)]",
    danger: "bg-[var(--danger)] text-[var(--on-danger)] border-[var(--danger)] hover:shadow-[4px_4px_0_var(--text)]",
  };
  return cn(
    "inline-flex items-center justify-center gap-2 border font-mono text-xs font-semibold uppercase tracking-[0.1em] transition duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-55 disabled:transform-none disabled:shadow-none",
    compact ? "min-h-10 px-4 text-[11px]" : "min-h-12 px-6",
    variants[variant],
    className,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  compact?: boolean;
  pending?: boolean;
  pendingLabel?: string;
}

export function Button({
  variant = "primary",
  compact = false,
  pending = false,
  pendingLabel,
  disabled,
  children,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, compact, className })}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
