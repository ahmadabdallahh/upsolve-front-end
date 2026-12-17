import { forwardRef, useId } from "react";
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  description?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({
  id,
  label,
  error,
  description,
  className,
  ...props
}, ref) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;
  const describedBy = [description ? descriptionId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="grid content-start gap-2">
      <label htmlFor={inputId} className="font-mono text-[11px] font-semibold uppercase leading-5 tracking-[0.1em] text-[var(--text-2)]">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        className={cn(
          "h-12 w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 text-sm leading-5 text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]",
          error && "border-[var(--danger)]",
          className,
        )}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {description ? <p id={descriptionId} className="text-xs leading-5 text-[var(--muted)]">{description}</p> : null}
      {error ? <p id={errorId} role="alert" className="text-xs leading-5 text-[var(--danger)]">{error}</p> : null}
    </div>
  );
});
