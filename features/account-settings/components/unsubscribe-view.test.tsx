import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import { UnsubscribeView } from "./unsubscribe-view";

const api = vi.hoisted(() => ({
  validateUnsubscribe: vi.fn(),
  confirmUnsubscribe: vi.fn(),
}));
vi.mock("../api", () => api);

const enMessages = {
  ...en,
  Unsubscribe: {
    ...en.Unsubscribe,
    confirmBody: "Confirm that you want to unsubscribe from the weekly summary.",
    confirm: "Confirm unsubscribe",
    submitting: "Unsubscribing",
  },
} as typeof en;
const arMessages = {
  ...ar,
  Unsubscribe: {
    ...ar.Unsubscribe,
    confirmBody: "أكّد أنك تريد إلغاء الاشتراك في الملخص الأسبوعي.",
    confirm: "تأكيد إلغاء الاشتراك",
    submitting: "جارٍ إلغاء الاشتراك",
  },
} as typeof ar;

describe("UnsubscribeView", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("validates the token on open without mutating, strips it from the URL, then confirms via POST", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/unsubscribe?token=tok%2F1");
    api.validateUnsubscribe.mockResolvedValueOnce({ valid: true });
    api.confirmUnsubscribe.mockResolvedValueOnce({ weeklySummary: false });
    render(
      <NextIntlClientProvider locale="en" messages={enMessages} timeZone="UTC">
        <UnsubscribeView token="tok/1" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Updating your weekly summary preference");
    expect(window.location.pathname).toBe("/unsubscribe");
    expect(window.location.search).toBe("");
    expect(await screen.findByRole("button", { name: "Confirm unsubscribe" })).toBeInTheDocument();
    expect(api.validateUnsubscribe).toHaveBeenCalledWith("tok/1", expect.any(AbortSignal));
    expect(api.confirmUnsubscribe).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Confirm unsubscribe" }));

    expect(await screen.findByText("You are unsubscribed")).toBeInTheDocument();
    expect(window.location.search).toBe("");
    expect(api.confirmUnsubscribe).toHaveBeenCalledWith("tok/1");
    expect(screen.getByRole("link", { name: "Manage email preferences" })).toHaveAttribute(
      "href",
      "/settings?tab=account&section=preferences",
    );
  });

  it("shows a localized Arabic error and retries validation", async () => {
    const user = userEvent.setup();
    api.validateUnsubscribe
      .mockRejectedValueOnce(new Error("server down"))
      .mockResolvedValueOnce({ valid: true });
    render(
      <NextIntlClientProvider locale="ar" messages={arMessages} timeZone="UTC">
        <UnsubscribeView token="tok" />
      </NextIntlClientProvider>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("تعذر إلغاء الاشتراك");
    await user.click(screen.getByRole("button", { name: "حاول مرة أخرى" }));
    await waitFor(() => expect(api.validateUnsubscribe).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole("button", { name: "تأكيد إلغاء الاشتراك" })).toBeInTheDocument();
    expect(api.confirmUnsubscribe).not.toHaveBeenCalled();
  });

  it("shows a missing-token error without calling the API", async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages} timeZone="UTC">
        <UnsubscribeView token={null} />
      </NextIntlClientProvider>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("missing its token");
    expect(api.validateUnsubscribe).not.toHaveBeenCalled();
    expect(api.confirmUnsubscribe).not.toHaveBeenCalled();
  });

  it("reads a hash token without putting it in the request URL", async () => {
    window.history.replaceState(null, "", "/unsubscribe#token=hash%2Ftoken");
    api.validateUnsubscribe.mockResolvedValueOnce({ valid: true });
    render(
      <NextIntlClientProvider locale="en" messages={enMessages} timeZone="UTC">
        <UnsubscribeView token={null} />
      </NextIntlClientProvider>,
    );
    expect(await screen.findByRole("button", { name: "Confirm unsubscribe" })).toBeInTheDocument();
    expect(api.validateUnsubscribe).toHaveBeenCalledWith("hash/token", expect.any(AbortSignal));
    expect(window.location.hash).toBe("");
  });
});
