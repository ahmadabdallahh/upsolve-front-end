"use client";

import { forwardRef, useId } from "react";
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { useValidationMessage } from "@/components/use-validation-message";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  description?: string;
  endAdornment?: import("react").ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { id, label, error, description, className, required, endAdornment, ...props },
  ref,
) {
  const generatedId = useId();
  const translate = useValidationMessage();
  const inputId = id ?? generatedId;
  const message = translate(error);
  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;
  const describedBy =
    [description ? descriptionId : null, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className="grid content-start gap-2">
      <label
        htmlFor={inputId}
        className="font-mono text-label-strong font-semibold uppercase leading-5 tracking-label text-[var(--text-2)]"
      >
        {label}
        {required ? (
          <span aria-hidden className="ms-1 text-[var(--danger)]">
            *
          </span>
        ) : null}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-label={label}
          required={required}
          aria-required={required || undefined}
          className={cn(
            "h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 text-sm leading-5 text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]",
            error && "border-[var(--danger)]",
            className,
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />
        {endAdornment}
      </div>
      {description ? (
        <p id={descriptionId} className="text-xs leading-5 text-[var(--muted)]">
          {description}
        </p>
      ) : null}
      {message ? (
        <p id={errorId} role="alert" className="text-xs leading-5 text-[var(--danger)]">
          {message}
        </p>
      ) : null}
    </div>
  );
});
