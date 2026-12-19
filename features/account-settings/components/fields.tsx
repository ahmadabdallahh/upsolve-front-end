import type { ReactNode } from "react";

const inputClass = "w-full border border-[var(--line-2)] bg-[var(--surface)] px-3 text-sm leading-5 text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-55";

export function SelectField({
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string; disabled?: boolean }[];
  disabled?: boolean;
}) {
  return (
    <label className="grid content-start gap-2">
      <span className="font-mono text-[11px] font-semibold uppercase leading-5 tracking-[0.1em] text-[var(--text-2)]">{label}</span>
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} h-12`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  maxLength,
  description,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  description?: string;
}) {
  return (
    <label className="grid content-start gap-2">
      <span className="font-mono text-[11px] font-semibold uppercase leading-5 tracking-[0.1em] text-[var(--text-2)]">{label}</span>
      <textarea
        aria-label={label}
        value={value}
        maxLength={maxLength}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} min-h-24 resize-y py-2`}
      />
      {description ? <span className="text-xs leading-5 text-[var(--muted)]">{description}</span> : null}
    </label>
  );
}

export function ToggleField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border border-[var(--line)] bg-[var(--surface-2)] p-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-4 accent-[var(--accent)]"
      />
      <span className="grid gap-0.5">
        <span className="text-sm font-semibold text-[var(--text)]">{label}</span>
        <span className="text-xs leading-5 text-[var(--muted)]">{description}</span>
      </span>
    </label>
  );
}

export function FormSection({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel-elevated grid min-w-0 gap-5 p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 className="text-lg font-extrabold uppercase tracking-[-0.01em]">{title}</h2>
          {description ? <p className="max-w-2xl text-xs leading-5 text-[var(--muted)]">{description}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
