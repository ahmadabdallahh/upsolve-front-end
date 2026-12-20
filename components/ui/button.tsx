"use client";

import { CircleNotch } from "@phosphor-icons/react";
import { forwardRef, type ButtonHTMLAttributes, type MouseEvent } from "react";
import { buttonStyles, type ButtonVariant } from "./button-styles";

export { buttonStyles, type ButtonVariant };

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
