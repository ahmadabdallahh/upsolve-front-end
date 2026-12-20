import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { UsersTab } from "./users-tab";
import en from "@/messages/en.json";

const adminId = "2f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";
const targetId = "1f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";
const target = {
  id: targetId,
  username: "student_1",
  email: "student@example.com",
  role: "user" as const,
  codeforcesHandle: null,
  isVerified: true,
  createdAt: "2026-01-03T10:15:00.000Z",
  displayName: "Student One",
  bio: null,
  links: {},
  avatarUrl: null,
  deactivatedAt: null,
};
const unverifiedTarget = {
  ...target,
  id: "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
  username: "unverified_1",
  email: "unverified@example.com",
  displayName: "Unverified One",
  isVerified: false,
};
const mutateRole = vi.fn().mockResolvedValue({ user: target });
const capturedFilters = vi.hoisted(() => ({
  current: undefined as undefined | { query?: string; role?: string; status?: string },
}));
const state = vi.hoisted(() => ({
  users: undefined as undefined | (typeof target)[],
  deactivate: vi.fn(),
  reactivate: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({
    data: {
      id: adminId,
      username: "admin",
      email: "admin@example.com",
      role: "admin",
      isVerified: true,
      createdAt: "2026-01-03T10:15:00.000Z",
    },
  }),
}));
vi.mock("sonner", () => ({
  toast: Object.assign((...args: unknown[]) => state.toast(...args), {
    success: (...args: unknown[]) => state.toast(...args),
    error: (...args: unknown[]) => state.toast(...args),
    info: vi.fn(),
  }),
}));
vi.mock("@/features/rbac/hooks", () => ({
  useSessionExpiredRedirect: () => false,
  useAdminUsersInfiniteQuery: (filters: { query?: string; role?: string; status?: string }) => {
    capturedFilters.current = filters;
    return {
      data: { pages: [{ users: state.users ?? [target], nextCursor: null }] },
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
      isFetching: false,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
      isFetchingNextPage: false,
      isFetchNextPageError: false,
    };
  },
  useAdminUserQuery: () => ({
    data: { user: { ...(state.users?.[0] ?? target), coachLinks: { students: [], coaches: [] } } },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
  }),
  useUpdateRoleMutation: () => ({ mutateAsync: mutateRole, isPending: false }),
  useDeactivateUserMutation: () => ({ mutateAsync: state.deactivate, isPending: false }),
  useReactivateUserMutation: () => ({ mutateAsync: state.reactivate, isPending: false }),
  useRevokeUserSessionsMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

function renderTab() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <UsersTab />
    </I18nProvider>,
  );
}

describe("UsersTab", () => {
  afterEach(() => {
    cleanup();
    mutateRole.mockClear();
    capturedFilters.current = undefined;
    state.users = undefined;
    state.deactivate.mockReset().mockResolvedValue(undefined);
    state.reactivate.mockReset().mockResolvedValue(undefined);
    state.toast.mockReset();
  });

  it("lists users and applies a role change from the detail panel", async () => {
    const user = userEvent.setup();
    renderTab();

    expect(screen.getByText("Student One")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "View detail" }));
    expect(screen.getByRole("heading", { name: "Student One" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Student One" })).toHaveFocus();

    await user.selectOptions(screen.getByRole("combobox", { name: "Change role" }), "coach");
    await user.click(screen.getByRole("button", { name: "Apply role" }));

    await waitFor(() => expect(mutateRole).toHaveBeenCalledWith("coach"));
  });

  it("submits search filters through the users query", async () => {
    const user = userEvent.setup();
    renderTab();

    await user.type(screen.getByPlaceholderText("Username, email, handle, or display name"), "ali");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(capturedFilters.current?.query).toBe("ali");
    expect(screen.getByText("Student One")).toBeInTheDocument();
  });

  it("shows verification status separately and explains role eligibility", async () => {
    const user = userEvent.setup();
    state.users = [unverifiedTarget];
    renderTab();

    expect(screen.getByText("Unverified One")).toBeInTheDocument();
    expect(screen.getAllByText("Unverified").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "View detail" }));
    expect(
      screen.getByText("Changing a role requires a verified, active account."),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: "Change role" }), "coach");
    expect(screen.getByRole("button", { name: "Apply role" })).toBeDisabled();
  });

  it("rejects search queries longer than 100 characters", async () => {
    const user = userEvent.setup();
    renderTab();

    await user.type(
      screen.getByPlaceholderText("Username, email, handle, or display name"),
      "a".repeat(101),
    );
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Use at most 100 characters.");
    expect(capturedFilters.current?.query).toBeUndefined();
  });

  it("names the target user when confirming deactivate and offers undo by reactivating", async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(screen.getByRole("button", { name: "View detail" }));
    await user.click(screen.getByRole("button", { name: "Deactivate" }));
    await user.click(screen.getByRole("button", { name: "Confirm deactivate Student One" }));
    await waitFor(() => expect(state.deactivate).toHaveBeenCalledOnce());

    const toastCall = state.toast.mock.calls.find(
      (call) => (call[1] as { action?: { onClick?: () => void } })?.action?.onClick,
    );
    if (!toastCall) throw new Error("deactivate undo toast not found");
    (toastCall[1] as { action: { onClick: () => void } }).action.onClick();

    await waitFor(() => expect(state.reactivate).toHaveBeenCalledOnce());
  });
});
