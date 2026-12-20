import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import { UnsubscribeView } from "./unsubscribe-view";

const api = vi.hoisted(() => ({ unsubscribeWeeklySummary: vi.fn() }));
vi.mock("../api", () => api);

describe("UnsubscribeView", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("calls the public unsubscribe endpoint and shows success", async () => {
    api.unsubscribeWeeklySummary.mockResolvedValueOnce({ weeklySummary: false });
    render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <UnsubscribeView token="tok/1" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Updating your weekly summary preference");
    expect(await screen.findByText("You are unsubscribed")).toBeInTheDocument();
    expect(api.unsubscribeWeeklySummary).toHaveBeenCalledWith("tok/1", expect.any(AbortSignal));
    expect(screen.getByRole("link", { name: "Manage email preferences" })).toHaveAttribute(
      "href",
      "/settings?tab=account&section=preferences",
    );
  });

  it("shows a localized Arabic error and retries", async () => {
    const user = userEvent.setup();
    api.unsubscribeWeeklySummary
      .mockRejectedValueOnce(new Error("server down"))
      .mockResolvedValueOnce({ weeklySummary: false });
    render(
      <NextIntlClientProvider locale="ar" messages={ar} timeZone="UTC">
        <UnsubscribeView token="tok" />
      </NextIntlClientProvider>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("تعذر إلغاء الاشتراك");
    await user.click(screen.getByRole("button", { name: "حاول مرة أخرى" }));
    await waitFor(() => expect(api.unsubscribeWeeklySummary).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("تم إلغاء الاشتراك")).toBeInTheDocument();
  });

  it("shows a missing-token error without calling the API", () => {
    render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <UnsubscribeView token={null} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("missing its token");
    expect(api.unsubscribeWeeklySummary).not.toHaveBeenCalled();
  });
});
