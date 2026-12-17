import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { RoleGate } from "./role-gate";

const session = vi.hoisted(() => ({
  user: { id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac", username: "coder", email: "coder@example.com", role: "user" as "user" | "admin" | "coach", isVerified: true, createdAt: "2026-01-03T10:15:00.000Z" },
}));

vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ data: session.user, isPending: false }),
}));

function renderGate(role: "admin" | "coach" | "user") {
  return render(
    <I18nProvider initialLocale="en">
      <RoleGate role={role}><p>Protected content</p></RoleGate>
    </I18nProvider>,
  );
}

describe("RoleGate", () => {
  afterEach(cleanup);

  it("renders children when the account has the exact role", () => {
    session.user.role = "admin";
    renderGate("admin");
    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });

  it("renders an explicit forbidden panel with a link to the account home", () => {
    session.user.role = "user";
    renderGate("admin");
    expect(screen.getByRole("heading", { name: "Wrong role for this page" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to dashboard" })).toHaveAttribute("href", "/dashboard");
  });

  it("sends admins and coaches to their own home from the forbidden panel", () => {
    session.user.role = "admin";
    renderGate("coach");
    expect(screen.getByRole("link", { name: "Back to admin console" })).toHaveAttribute("href", "/admin");
  });
});
