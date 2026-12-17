import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "./i18n-provider";
import { LanguageToggle } from "./language-toggle";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe("LanguageToggle", () => {
  beforeEach(() => {
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
    localStorage.clear();
  });

  afterEach(cleanup);

  it("toggles language, direction, and localStorage", () => {
    render(<I18nProvider><LanguageToggle /></I18nProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Switch language to Arabic" }));

    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(localStorage.getItem("language")).toBe("ar");
    expect(screen.getByRole("button", { name: "التبديل إلى الإنجليزية" })).toHaveTextContent("AR");

    fireEvent.click(screen.getByRole("button", { name: "التبديل إلى الإنجليزية" }));

    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(localStorage.getItem("language")).toBe("en");
    expect(screen.getByRole("button", { name: "Switch language to Arabic" })).toHaveTextContent("EN");
  });

  it("reflects the language already applied to the document", () => {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";

    render(<I18nProvider><LanguageToggle /></I18nProvider>);

    expect(screen.getByRole("button", { name: "التبديل إلى الإنجليزية" })).toHaveTextContent("AR");
  });
});
