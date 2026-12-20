import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import ar from "@/messages/ar.json";
import { SignupForm } from "./signup-form";
import en from "@/messages/en.json";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../hooks", () => ({
  useSignupMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

describe("SignupForm", () => {
  afterEach(cleanup);

  it("renders an optional Codeforces handle field and no forgot-password link", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider initialLocale="en" initialMessages={en}>
          <SignupForm />
        </I18nProvider>
      </QueryClientProvider>,
    );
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
});
