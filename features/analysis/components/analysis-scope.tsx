"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { ScopeFormState, ScopeValidation, ScopeMode } from "../selection";

const MODES: ScopeMode[] = ["full", "dateRange", "contestIds"];

export function AnalysisScopeFields({
  value,
  validation,
  onChange,
  disabled = false,
}: {
  value: ScopeFormState;
  validation: ScopeValidation;
  onChange: (next: ScopeFormState) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("Analysis.scope");
  const today = new Date().toISOString().slice(0, 10);
  const [touched, setTouched] = useState({ dateRange: false, contestIds: false });
  const showDateErrors = touched.dateRange || value.from.trim() !== "" || value.to.trim() !== "";
  const showContestErrors = touched.contestIds || value.contestIds.trim() !== "";
  const errors = {
    from: showDateErrors ? validation.errors.from : undefined,
    to: showDateErrors ? validation.errors.to : undefined,
    contestIds: showContestErrors ? validation.errors.contestIds : undefined,
  };

  function update(patch: Partial<ScopeFormState>) {
    onChange({ ...value, ...patch });
  }

  return (
    <fieldset
      disabled={disabled}
      className="grid gap-4 border border-[var(--line)] bg-[var(--surface)] p-4"
    >
      <legend className="px-1 font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
        {t("legend")}
      </legend>
      <div className="flex flex-wrap gap-2">
        {MODES.map((mode) => (
          <label
            key={mode}
            className={`inline-flex min-h-control cursor-pointer items-center gap-2 border px-3 font-mono text-label-strong uppercase tracking-[0.08em] transition ${
              value.mode === mode
                ? "border-[var(--accent)] text-[var(--accent)]"
                : "border-[var(--line-2)] text-[var(--text-2)] hover:text-[var(--text)]"
            }`}
          >
            <input
              type="radio"
              name="analysis-scope"
              value={mode}
              checked={value.mode === mode}
              onChange={() => {
                setTouched({ dateRange: false, contestIds: false });
                update({ mode });
              }}
              className="accent-[var(--accent)]"
            />
            {t(mode)}
          </label>
        ))}
      </div>

      {value.mode === "full" ? (
        <p className="text-xs leading-5 text-[var(--muted)]">{t("fullDescription")}</p>
      ) : null}

      {value.mode === "dateRange" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-2">
            <label
              htmlFor="analysis-scope-from"
              className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--text-2)]"
            >
              {t("fromLabel")}
            </label>
            <input
              id="analysis-scope-from"
              type="date"
              min="2000-01-01"
              max={today}
              value={value.from}
              onChange={(event) => {
                setTouched((current) => ({ ...current, dateRange: true }));
                update({ from: event.target.value });
              }}
              onBlur={() => setTouched((current) => ({ ...current, dateRange: true }))}
              aria-invalid={errors.from ? true : undefined}
              aria-describedby={errors.from ? "analysis-scope-from-error" : undefined}
              className="h-11 w-full border border-[var(--line-2)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
            />
            {errors.from ? (
              <p
                id="analysis-scope-from-error"
                role="alert"
                className="text-xs text-[var(--danger)]"
              >
                {t(`errors.${errors.from}`)}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <label
              htmlFor="analysis-scope-to"
              className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--text-2)]"
            >
              {t("toLabel")}
            </label>
            <input
              id="analysis-scope-to"
              type="date"
              min="2000-01-01"
              max={today}
              value={value.to}
              onChange={(event) => {
                setTouched((current) => ({ ...current, dateRange: true }));
                update({ to: event.target.value });
              }}
              onBlur={() => setTouched((current) => ({ ...current, dateRange: true }))}
              aria-invalid={errors.to ? true : undefined}
              aria-describedby={errors.to ? "analysis-scope-to-error" : undefined}
              className="h-11 w-full border border-[var(--line-2)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
            />
            {errors.to ? (
              <p id="analysis-scope-to-error" role="alert" className="text-xs text-[var(--danger)]">
                {t(`errors.${errors.to}`)}
              </p>
            ) : null}
          </div>
          <p className="text-xs leading-5 text-[var(--muted)] sm:col-span-2">
            {t("dateRangeDescription")}
          </p>
        </div>
      ) : null}

      {value.mode === "contestIds" ? (
        <div className="grid gap-2">
          <label
            htmlFor="analysis-scope-contests"
            className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--text-2)]"
          >
            {t("contestIdsLabel")}
          </label>
          <input
            id="analysis-scope-contests"
            value={value.contestIds}
            onChange={(event) => {
              setTouched((current) => ({ ...current, contestIds: true }));
              update({ contestIds: event.target.value });
            }}
            onBlur={() => setTouched((current) => ({ ...current, contestIds: true }))}
            placeholder={t("contestIdsPlaceholder")}
            dir="ltr"
            autoComplete="off"
            aria-invalid={errors.contestIds ? true : undefined}
            aria-describedby={errors.contestIds ? "analysis-scope-contests-error" : undefined}
            className="h-11 w-full border border-[var(--line-2)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]"
          />
          {errors.contestIds ? (
            <p
              id="analysis-scope-contests-error"
              role="alert"
              className="text-xs text-[var(--danger)]"
            >
              {t(`errors.${errors.contestIds}`)}
            </p>
          ) : null}
          <p className="text-xs leading-5 text-[var(--muted)]">{t("contestIdsDescription")}</p>
        </div>
      ) : null}
    </fieldset>
  );
}
