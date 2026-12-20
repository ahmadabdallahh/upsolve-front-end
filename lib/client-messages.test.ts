import { describe, expect, it } from "vitest";
import { pickClientMessages } from "./client-messages";
import en from "@/messages/en.json";

describe("pickClientMessages", () => {
  it("keeps only static-page client namespaces on marketing routes", () => {
    const picked = pickClientMessages("/about", en as never) as Record<string, unknown>;
    expect(picked).toHaveProperty("Common");
    expect(picked).toHaveProperty("ThemeToggle");
    expect((picked.Landing as { footer?: unknown }).footer).toBeTruthy();
    expect(picked).not.toHaveProperty("Settings");
    expect(picked).not.toHaveProperty("Report");
  });

  it("filters app routes and falls back to the full catalog for unknown routes", () => {
    const dashboard = pickClientMessages("/dashboard", en as never) as Record<string, unknown>;
    expect(dashboard).toHaveProperty("Analysis");
    expect(dashboard).not.toHaveProperty("Admin");
    expect(pickClientMessages("/unknown", en as never)).toBe(en);
    expect(pickClientMessages(null, en as never)).toBe(en);
  });

  it("includes shared chrome namespaces in every scoped catalog", () => {
    for (const path of [
      "/dashboard",
      "/settings",
      "/training",
      "/contests",
      "/compare",
      "/reports/1",
      "/shared/t",
      "/admin",
      "/coach/students/1",
      "/about",
    ]) {
      const picked = pickClientMessages(path, en as never) as Record<string, unknown>;
      expect(picked, `${path} needs ErrorPage`).toHaveProperty("ErrorPage");
      expect(picked, `${path} needs Rbac`).toHaveProperty("Rbac");
      expect(picked, `${path} needs Common`).toHaveProperty("Common");
    }
  });

  it("keeps RBAC and profile namespaces on coach routes", () => {
    const coach = pickClientMessages("/coach/students/1", en as never) as Record<string, unknown>;
    expect(coach).toHaveProperty("Rbac");
    expect(coach).toHaveProperty("Settings");
    expect((coach.Settings as Record<string, unknown>).profile).toBeTruthy();
  });
});
