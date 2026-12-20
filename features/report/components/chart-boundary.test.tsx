import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import en from "@/messages/en.json";
import { ChartBoundary } from "./chart-boundary";

let shouldThrow = true;

function FlakyChart() {
  if (shouldThrow) throw new Error("chart failed");
  return <p>Chart recovered</p>;
}

describe("ChartBoundary", () => {
  beforeEach(() => {
    shouldThrow = true;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => cleanup());

  it("re-renders the chart on retry without reloading the page", async () => {
    const user = userEvent.setup();

    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <ChartBoundary>
          <FlakyChart />
        </ChartBoundary>
      </I18nProvider>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Could not render this chart");
    shouldThrow = false;
    await user.click(screen.getByRole("button"));

    expect(screen.getByText("Chart recovered")).toBeInTheDocument();
  });
});
