import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { AnalysisScopeFields } from "./analysis-scope";
import { EMPTY_SCOPE_FORM, validateScopeForm } from "../selection";
import en from "@/messages/en.json";

describe("AnalysisScopeFields", () => {
  afterEach(cleanup);

  it("switches modes and reports edited contest input", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AnalysisScopeFields
          value={EMPTY_SCOPE_FORM}
          validation={validateScopeForm(EMPTY_SCOPE_FORM)}
          onChange={onChange}
        />
      </I18nProvider>,
    );

    expect(screen.getByRole("radio", { name: "Full history" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Contest IDs" }));
    expect(onChange).toHaveBeenCalledWith({ ...EMPTY_SCOPE_FORM, mode: "contestIds" });

    const next = { ...EMPTY_SCOPE_FORM, mode: "contestIds" as const, contestIds: "1900,1901" };
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AnalysisScopeFields
          value={next}
          validation={validateScopeForm(next)}
          onChange={onChange}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("textbox", { name: "Contest IDs" })).toHaveValue("1900,1901");
  });

  it("shows date validation errors", () => {
    const state = {
      ...EMPTY_SCOPE_FORM,
      mode: "dateRange" as const,
      from: "2026-02-01",
      to: "2026-01-01",
    };
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AnalysisScopeFields
          value={state}
          validation={validateScopeForm(state)}
          onChange={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The end date must be on or after the start date.",
    );
  });

  it("hides required errors before date range input and uses a clear example placeholder", () => {
    const state = { ...EMPTY_SCOPE_FORM, mode: "dateRange" as const };
    const { rerender } = render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AnalysisScopeFields
          value={state}
          validation={validateScopeForm(state)}
          onChange={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    const contests = { ...EMPTY_SCOPE_FORM, mode: "contestIds" as const };
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AnalysisScopeFields
          value={contests}
          validation={validateScopeForm(contests)}
          onChange={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Contest IDs" })).toHaveAttribute(
      "placeholder",
      "e.g. 1900, 1901, 1902",
    );
  });
});
