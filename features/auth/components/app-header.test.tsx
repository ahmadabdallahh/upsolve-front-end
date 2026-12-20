import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, cleanup, fireEvent, within } from "@testing-library/react";
import { I18nProvider } from "@/components/i18n-provider";
import { AppHeader } from "./app-header";
import en from "@/messages/en.json";

const session = vi.hoisted(() => ({
  user: {
    id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
    username: "coder",
    email: "coder@example.com",
    role: "user" as "user" | "admin" | "coach",
    isVerified: true,
    createdAt: "2026-01-03T10:15:00.000Z",
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/dashboard",
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../hooks", () => ({
  useSessionQuery: () => ({ data: session.user }),
  useLogoutMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

describe("AppHeader role navigation", () => {
  afterEach(cleanup);

  it("shows only role-specific links for users, coaches, and admins", () => {
    session.user.role = "user";
    const { rerender } = render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AppHeader />
      </I18nProvider>,
    );
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Compare" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Compare" })).toHaveAttribute("href", "/compare");
    expect(screen.getByRole("link", { name: "Contests" })).toHaveAttribute("href", "/contests");
    expect(screen.getByRole("link", { name: "Training" })).toHaveAttribute("href", "/training");
    expect(screen.queryByRole("link", { name: "Admin" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Coach" })).not.toBeInTheDocument();

    session.user.role = "admin";
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AppHeader />
      </I18nProvider>,
    );
    expect(screen.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("link", { name: "Training" })).toHaveAttribute("href", "/training");

    session.user.role = "coach";
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AppHeader />
      </I18nProvider>,
    );
    expect(screen.getByRole("link", { name: "Coach" })).toHaveAttribute("href", "/coach");
    expect(screen.getByRole("link", { name: "Training" })).toHaveAttribute("href", "/training");
  });

  it("uses a menu button below the desktop breakpoint and keeps the email out of the header", () => {
    session.user.role = "user";
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AppHeader />
      </I18nProvider>,
    );
    expect(screen.queryByText("coder@example.com")).not.toBeInTheDocument();
    const menuButton = screen.getByRole("button", { name: "Open menu" });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(menuButton);
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    const panel = document.getElementById("app-mobile-menu") as HTMLElement;
    expect(within(panel).getByRole("link", { name: "Settings" })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(within(panel).getByRole("button", { name: "Log out" })).toBeInTheDocument();
  });
});
