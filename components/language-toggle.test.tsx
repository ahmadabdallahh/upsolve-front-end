import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import ar from "@/messages/ar.json";
import { I18nProvider } from "./i18n-provider";
import { LanguageToggle } from "./language-toggle";
import en from "@/messages/en.json";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/",
}));

describe("LanguageToggle", () => {
  beforeEach(() => {
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
    localStorage.clear();
  });

  afterEach(cleanup);

  it("toggles language, direction, and localStorage", async () => {
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <LanguageToggle />
      </I18nProvider>,
    );
    const toArabic = screen.getByRole("button", { name: "Switch language to Arabic" });
    expect(toArabic).toHaveTextContent("عربي");
    expect(toArabic).toHaveAttribute("title", "Switch language to Arabic");
    expect(toArabic).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toArabic);

    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(localStorage.getItem("language")).toBe("ar");
    expect(document.cookie).toContain("language=ar");
    const toEnglish = await screen.findByRole("button", { name: "التبديل إلى الإنجليزية" });
    expect(toEnglish).toHaveTextContent("EN");
    expect(toEnglish).toHaveAttribute("title", "التبديل إلى الإنجليزية");
    expect(toEnglish).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(toEnglish);

    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(localStorage.getItem("language")).toBe("en");
    expect(document.cookie).toContain("language=en");
    const backToArabic = await screen.findByRole("button", { name: "Switch language to Arabic" });
    expect(backToArabic).toHaveTextContent("عربي");
  });

  it("reflects the language already applied to the document", () => {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";

    render(
      <NextIntlClientProvider locale="ar" messages={ar}>
        <I18nProvider initialLocale="ar" initialMessages={ar}>
          <LanguageToggle />
        </I18nProvider>
      </NextIntlClientProvider>,
    );

    const button = screen.getByRole("button", { name: "التبديل إلى الإنجليزية" });
    expect(button).toHaveTextContent("EN");
    expect(button).toHaveAttribute("aria-pressed", "true");
  });
});
