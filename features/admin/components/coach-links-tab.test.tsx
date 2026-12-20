import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { CoachLinksTab } from "./coach-links-tab";
import en from "@/messages/en.json";

const coach = {
  id: "0f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
  username: "coach_1",
  email: "coach@example.com",
  role: "coach" as const,
  isVerified: true,
  createdAt: "2026-01-02T10:15:00.000Z",
  displayName: null,
  bio: null,
  links: {},
  avatarUrl: null,
  deactivatedAt: null,
  codeforcesHandle: null,
};
const student = {
  ...coach,
  id: "1f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
  username: "student_1",
  email: "student@example.com",
  role: "user" as const,
};
const unverifiedStudent = {
  ...student,
  id: "2f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
  username: "unverified_student",
  email: "unverified@example.com",
  displayName: "Unverified Student",
  isVerified: false,
};
const link = {
  student,
  eligible: true,
  createdAt: "2026-01-03T10:15:00.000Z",
  createdBy: coach.id,
};

const state = vi.hoisted(() => ({
  optionsError: null as unknown,
  students: undefined as undefined | (typeof student | typeof unverifiedStudent)[],
  assign: vi.fn(),
  remove: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: Object.assign((...args: unknown[]) => state.toast(...args), {
    success: (...args: unknown[]) => state.toast(...args),
    error: vi.fn(),
  }),
}));
vi.mock("@/features/rbac/hooks", () => ({
  useSessionExpiredRedirect: () => false,
  useAdminUserOptionsQuery: (role: "coach" | "user") => ({
    data: {
      pages: [
        { users: role === "coach" ? [coach] : (state.students ?? [student]), nextCursor: null },
      ],
    },
    isPending: false,
    isError: Boolean(state.optionsError),
    error: state.optionsError,
    isFetching: false,
    hasNextPage: false,
    fetchNextPage: vi.fn(),
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    refetch: vi.fn(),
  }),
  useAdminCoachStudentsQuery: () => ({
    data: { pages: [{ students: [link], nextCursor: null }] },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
    hasNextPage: false,
    fetchNextPage: vi.fn(),
    isFetchingNextPage: false,
    isFetchNextPageError: false,
  }),
  useAssignCoachStudentMutation: () => ({ mutateAsync: state.assign, isPending: false }),
  useRemoveCoachStudentMutation: () => ({
    mutateAsync: state.remove,
    isPending: false,
    variables: undefined,
  }),
}));

function renderTab() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <CoachLinksTab />
    </I18nProvider>,
  );
}

describe("CoachLinksTab", () => {
  afterEach(() => {
    cleanup();
    state.optionsError = null;
    state.students = undefined;
    state.assign.mockReset().mockResolvedValue(undefined);
    state.remove.mockReset().mockResolvedValue(undefined);
    state.toast.mockReset();
  });

  it("shows stored links and keeps the placeholder coach selection", async () => {
    const user = userEvent.setup();
    renderTab();

    expect(screen.getByRole("heading", { name: "student_1" })).toBeInTheDocument();
    expect(screen.getByText(/student@example\.com/)).toBeInTheDocument();
    const select = screen.getByRole("combobox", { name: "Coach" });
    await user.selectOptions(select, "");
    expect(select).toHaveValue("");
  });

  it("shows an error state instead of empty data when coach options fail", () => {
    state.optionsError = new ApiError("Options failed", 500, "INTERNAL_ERROR");
    renderTab();
    expect(screen.getByRole("heading", { name: "Could not load coach links" })).toBeInTheDocument();
  });

  it("lists unverified students as disabled with an eligibility hint", () => {
    state.students = [student, unverifiedStudent];
    renderTab();

    const select = screen.getByRole("combobox", { name: "Student" });
    const option = screen.getByRole("option", {
      name: /unverified_student.*Unverified \(not eligible\)/,
    });
    expect(option).toBeDisabled();
    expect(
      screen.getByText(
        "Unverified accounts are listed but cannot be linked until they verify their email.",
      ),
    ).toBeInTheDocument();
    expect(select).toBeInTheDocument();
  });

  it("shows the forbidden panel when options return 403", () => {
    state.optionsError = new ApiError("Forbidden", 403, "FORBIDDEN");
    renderTab();
    expect(screen.getByRole("heading", { name: "Wrong role for this page" })).toBeInTheDocument();
  });

  it("confirms unlink by name and offers an undo that re-assigns the student", async () => {
    const user = userEvent.setup();
    renderTab();

    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Confirm remove student_1" }));
    await waitFor(() => expect(state.remove).toHaveBeenCalledWith(student.id));

    const toastCall = state.toast.mock.calls.find(
      (call) => (call[1] as { action?: { onClick?: () => void } })?.action?.onClick,
    );
    if (!toastCall) throw new Error("unlink undo toast not found");
    (toastCall[1] as { action: { onClick: () => void } }).action.onClick();

    await waitFor(() => expect(state.assign).toHaveBeenCalledWith(student.id));
  });
});
