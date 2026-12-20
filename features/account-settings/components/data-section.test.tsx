import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { DataSection } from "./data-section";
import en from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  exportAccountData: vi.fn(),
  downloadBlob: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("../api", () => ({
  exportAccountData: mocks.exportAccountData,
}));
vi.mock("../hooks", () => ({
  useDeactivateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useReactivateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/features/rbac/helpers", () => ({
  downloadBlob: mocks.downloadBlob,
}));

describe("DataSection export", () => {
  afterEach(() => {
    cleanup();
    mocks.exportAccountData.mockReset();
    mocks.downloadBlob.mockReset();
  });

  it("downloads account exports through the shared downloadBlob helper", async () => {
    const blob = new Blob(["[]"], { type: "application/json" });
    mocks.exportAccountData.mockResolvedValueOnce(blob);
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider initialLocale="en" initialMessages={en}>
          <DataSection />
        </I18nProvider>
      </QueryClientProvider>,
    );

    const passwordInput = screen.getAllByLabelText("Password")[0];
    expect(passwordInput).toHaveAttribute("autocomplete", "current-password");
    await user.type(passwordInput, "secret-pass");
    await user.click(screen.getByRole("button", { name: "Download JSON" }));
    await waitFor(() =>
      expect(mocks.exportAccountData).toHaveBeenCalledWith("json", "secret-pass"),
    );
    expect(mocks.downloadBlob).toHaveBeenCalledWith(blob, "upsolve-export.json");
    await waitFor(() => expect(passwordInput).toHaveValue(""));
  });

  it("disables permanent deletion until the password and DELETE confirmation are filled", async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider initialLocale="en" initialMessages={en}>
          <DataSection />
        </I18nProvider>
      </QueryClientProvider>,
    );
    const deleteButton = screen.getByRole("button", { name: "Delete account" });
    expect(deleteButton).toBeDisabled();

    const passwordInputs = screen.getAllByLabelText("Password");
    await user.type(passwordInputs[passwordInputs.length - 1], "secret-pass");
    expect(deleteButton).toBeDisabled();

    await user.type(screen.getByLabelText("Type DELETE to confirm"), "DELETE");
    expect(deleteButton).toBeEnabled();
  });
});
