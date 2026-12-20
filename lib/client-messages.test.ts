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
});
