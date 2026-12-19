"use client";

import { CircleNotch } from "@phosphor-icons/react";
import { forwardRef, type ButtonHTMLAttributes, type MouseEvent } from "react";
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
    primary:
      "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)] hover:shadow-text-sm",
    secondary:
      "bg-[var(--surface)] text-[var(--text)] border-[var(--line-2)] hover:shadow-accent-sm",
    ghost: "bg-transparent text-[var(--text)] border-transparent hover:bg-[var(--surface-2)]",
    danger:
      "bg-[var(--danger)] text-[var(--on-danger)] border-[var(--danger)] hover:shadow-text-sm",
  };
  return cn(
    "inline-flex items-center justify-center gap-2 border font-mono text-xs font-semibold uppercase tracking-label transition duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-0 active:shadow-none aria-disabled:cursor-not-allowed aria-disabled:opacity-55 aria-disabled:transform-none aria-disabled:shadow-none disabled:cursor-not-allowed disabled:opacity-55 disabled:transform-none disabled:shadow-none rtl:hover:translate-x-0.5",
    compact ? "min-h-control px-4 text-label" : "min-h-12 px-6",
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

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    compact = false,
    pending = false,
    pendingLabel,
    disabled,
    children,
    className,
    type = "button",
    onClick,
    ...props
  },
  ref,
) {
  const inactive = disabled || pending;
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (inactive) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.(event);
  }
  return (
    <button
      ref={ref}
      type={type}
      className={buttonStyles({ variant, compact, className })}
      disabled={disabled}
      aria-disabled={inactive || undefined}
      aria-busy={pending || undefined}
      onClick={handleClick}
      {...props}
    >
      {pending ? <CircleNotch className="size-4 animate-spin" weight="bold" aria-hidden /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
});
