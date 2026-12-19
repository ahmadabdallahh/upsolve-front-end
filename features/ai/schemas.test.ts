import { describe, expect, it } from "vitest";
import { parseCustomModelsText } from "./schemas";

describe("parseCustomModelsText", () => {
  it("parses tagged model lines", () => {
    const result = parseCustomModelsText(
      "mock-fast | Mock Fast | free | fast,coding\nmock-reasoning",
    );
    expect(result.error).toBeUndefined();
    expect(result.models).toEqual([
      { id: "mock-fast", label: "Mock Fast", tier: "free", capabilities: ["fast", "coding"] },
      { id: "mock-reasoning" },
    ]);
  });

  it("reports invalid tags", () => {
    expect(parseCustomModelsText("m1 | M1 | cheap").error).toContain("free");
    expect(parseCustomModelsText("m1 | M1 | paid | smart").error).toContain("fast");
  });
});
