"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { TextField } from "@/components/ui/text-field";

interface PasswordFieldProps {
  id: string;
  label: string;
  error?: string;
  description?: string;
  autoComplete?: string;
  placeholder?: string;
  name?: string;
  value?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  required?: boolean;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField({ id, label, error, description, ...props }, ref) {
    const t = useTranslations("Auth.passwordField");
    const [visible, setVisible] = useState(false);
    return (
      <TextField
        ref={ref}
        id={id}
        label={label}
        error={error}
        description={description}
        dir="ltr"
        type={visible ? "text" : "password"}
        className="pe-20"
        endAdornment={
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? t("hideLabel") : t("showLabel")}
            aria-pressed={visible}
            aria-controls={id}
            className="absolute inset-y-0 end-1 my-auto flex min-h-control min-w-control items-center justify-center gap-1 border border-[var(--line)] bg-[var(--surface)] px-2 font-mono text-label font-semibold uppercase tracking-[0.06em] text-[var(--text-2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {visible ? (
              <EyeSlash size={14} weight="light" aria-hidden />
            ) : (
              <Eye size={14} weight="light" aria-hidden />
            )}
            {visible ? t("hide") : t("show")}
          </button>
        }
        {...props}
      />
    );
  },
);
