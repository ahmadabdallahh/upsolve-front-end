import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import GlobalError from "./global-error";

function renderError(message = "raw failure detail", reset = vi.fn()) {
  render(<GlobalError error={new Error(message)} reset={reset} />);
  return { reset };
}

describe("GlobalError", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    document.cookie = "language=; path=/; max-age=0";
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
    vi.unstubAllEnvs();
  });

  it("renders branded English copy with retry, dashboard, and home actions", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    renderError("Something specific broke", reset);

    expect(screen.getByRole("heading", { name: en.ErrorPage.title })).toBeInTheDocument();
    expect(screen.getByText(en.ErrorPage.description)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: en.ErrorPage.dashboard })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByRole("link", { name: en.ErrorPage.home })).toHaveAttribute("href", "/");
    await user.click(screen.getByRole("button", { name: en.ErrorPage.retry }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it("localizes to Arabic with rtl when stored locale is Arabic", () => {
    window.localStorage.setItem("language", "ar");
    renderError();

    expect(document.documentElement).toHaveAttribute("lang", "ar");
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(screen.getByRole("heading", { name: ar.ErrorPage.title })).toBeInTheDocument();
    expect(screen.getByText(ar.ErrorPage.description)).toBeInTheDocument();
  });

  it("detects locale from the document when storage is empty", () => {
    document.documentElement.lang = "ar";
    renderError();
    expect(screen.getByRole("heading", { name: ar.ErrorPage.title })).toBeInTheDocument();
  });

  it("hides the raw error message in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    renderError("secret internal details");
    expect(screen.queryByText("secret internal details")).not.toBeInTheDocument();
    expect(screen.getByText(en.ErrorPage.description)).toBeInTheDocument();
  });
});
