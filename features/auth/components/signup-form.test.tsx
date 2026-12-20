import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import ar from "@/messages/ar.json";
import { SignupForm } from "./signup-form";
import en from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../hooks", () => ({
  useSignupMutation: () => ({ mutateAsync: mocks.mutateAsync, isPending: false }),
}));

function renderForm() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider initialLocale="en" initialMessages={en}>
        <SignupForm />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("SignupForm", () => {
  beforeEach(() => {
    mocks.mutateAsync.mockReset();
    mocks.mutateAsync.mockResolvedValue({});
    mocks.push.mockReset();
    window.sessionStorage.clear();
  });
  afterEach(cleanup);

  it("renders an optional Codeforces handle field and no forgot-password link", () => {
    renderForm();
    expect(screen.getByLabelText("Codeforces handle (optional)")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Forgot password" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
    expect(screen.getByRole("link", { name: "Support" })).toHaveAttribute("href", "/support");
  });

  it("renders Arabic labels without English UI copy", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <NextIntlClientProvider locale="ar" messages={ar} timeZone="UTC">
          <SignupForm />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByLabelText("اسم المستخدم")).toBeInTheDocument();
    expect(screen.getByLabelText("البريد الإلكتروني")).toBeInTheDocument();
    expect(screen.getByLabelText("كلمة المرور")).toBeInTheDocument();
    expect(screen.getByLabelText("تأكيد كلمة المرور")).toBeInTheDocument();
    expect(screen.getByLabelText("معرّف Codeforces (اختياري)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "إنشاء حساب" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "نسيت كلمة المرور" })).not.toBeInTheDocument();
    expect(screen.queryByText("Username")).not.toBeInTheDocument();
    expect(screen.queryByText("Password")).not.toBeInTheDocument();
    expect(screen.queryByText("Confirm password")).not.toBeInTheDocument();
    expect(screen.queryByText("Create account")).not.toBeInTheDocument();
  });

  it("blocks an invalid optional Codeforces handle and submits a valid one", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText("Username"), "coder_17");
    await user.type(screen.getByLabelText("Email"), "coder@example.com");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.type(screen.getByLabelText("Confirm password"), "correct horse battery");
    const handle = screen.getByLabelText("Codeforces handle (optional)");
    await user.type(handle, "bad handle!");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(mocks.mutateAsync).not.toHaveBeenCalled();
    expect(handle).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(en.Validation.handleChars)).toBeInTheDocument();

    await user.clear(handle);
    await user.type(handle, "  tourist  ");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledOnce());
    expect(window.sessionStorage.getItem("upsolve:pending-handle")).toBe("tourist");
    expect(mocks.push).toHaveBeenCalledWith("/verify-email?email=coder%40example.com");
  });

  it("allows an empty optional Codeforces handle", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText("Username"), "coder_17");
    await user.type(screen.getByLabelText("Email"), "coder@example.com");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.type(screen.getByLabelText("Confirm password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledOnce());
    expect(window.sessionStorage.getItem("upsolve:pending-handle")).toBeNull();
  });
});
