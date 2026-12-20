import { describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import { loadLocaleCatalog } from "./locale-catalog";

const loaders = {
  en: async () => ({ default: en as never }),
  ar: async () => ({ default: ar as never }),
};

describe("loadLocaleCatalog", () => {
  it("returns the requested locale when it loads", async () => {
    await expect(loadLocaleCatalog("ar", loaders)).resolves.toBe(ar);
  });

  it("falls back to the full English catalog when the locale import fails", async () => {
    const failing = {
      ...loaders,
      ar: vi.fn(async () => {
        throw new Error("chunk failed");
      }),
    };
    await expect(loadLocaleCatalog("ar", failing)).resolves.toBe(en);
    expect(failing.ar).toHaveBeenCalled();
  });

  it("does not mask a failure of the fallback itself", async () => {
    const failing = {
      ar: async () => {
        throw new Error("chunk failed");
      },
      en: async () => {
        throw new Error("no fallback");
      },
    };
    await expect(loadLocaleCatalog("ar", failing)).rejects.toThrow("no fallback");
  });
});
