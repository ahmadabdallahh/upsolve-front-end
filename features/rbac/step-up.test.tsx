import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adminStepUpBody, clearStepUpPassword } from "./step-up";
import { StepUpProvider, useAdminStepUp } from "./step-up-provider";

const mocks = vi.hoisted(() => ({ user: undefined as { id: string } | undefined }));

vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ data: mocks.user }),
}));

function Field() {
  const { password, setPassword } = useAdminStepUp();
  return (
    <input
      aria-label="step-up password"
      value={password}
      onChange={(event) => setPassword(event.target.value)}
    />
  );
}

function tree() {
  return (
    <StepUpProvider>
      <Field />
    </StepUpProvider>
  );
}

describe("admin step-up password lifecycle", () => {
  beforeEach(() => {
    mocks.user = { id: "admin-1" };
  });
  afterEach(() => {
    cleanup();
    mocks.user = undefined;
  });

  it("keeps the exact value without trimming", async () => {
    const user = userEvent.setup();
    render(tree());
    await user.type(screen.getByLabelText("step-up password"), "  s3cret  ");
    expect(adminStepUpBody()).toEqual({ password: "  s3cret  " });
  });

  it("is cleared on unmount so the next admin cannot inherit it", async () => {
    const user = userEvent.setup();
    const view = render(tree());
    await user.type(screen.getByLabelText("step-up password"), "secret");
    expect(adminStepUpBody()).toEqual({ password: "secret" });
    view.unmount();
    expect(adminStepUpBody()).toEqual({});
  });

  it("is cleared when the session user changes or logs out", async () => {
    const user = userEvent.setup();
    const view = render(tree());
    await user.type(screen.getByLabelText("step-up password"), "secret");

    act(() => {
      mocks.user = { id: "admin-2" };
      view.rerender(tree());
    });
    await waitFor(() => {
      expect(screen.getByLabelText<HTMLInputElement>("step-up password").value).toBe("");
    });
    await waitFor(() => expect(adminStepUpBody()).toEqual({}));

    await user.type(screen.getByLabelText("step-up password"), "second");
    act(() => {
      mocks.user = undefined;
      view.rerender(tree());
    });
    await waitFor(() => expect(adminStepUpBody()).toEqual({}));
  });

  it("is cleared after a failed mutation", async () => {
    const user = userEvent.setup();
    render(tree());
    await user.type(screen.getByLabelText("step-up password"), "wrong");
    act(() => clearStepUpPassword());
    expect(screen.getByLabelText<HTMLInputElement>("step-up password").value).toBe("");
    expect(adminStepUpBody()).toEqual({});
  });
});
