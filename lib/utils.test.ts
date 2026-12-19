import { afterEach, describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "./utils";

describe("errorMessage Arabic API errors", () => {
  const originalLang = document.documentElement.lang;

  afterEach(() => {
    document.documentElement.lang = originalLang;
  });

  it("maps known API codes to Arabic and falls back to the localized fallback", () => {
    document.documentElement.lang = "ar";
    expect(
      errorMessage(new ApiError("Too many requests.", 429, "RATE_LIMITED"), "حاول مرة أخرى."),
    ).toBe("طلبات كثيرة جدًا. انتظر ثم حاول مرة أخرى.");
    expect(
      errorMessage(new ApiError("Unknown failure.", 400, "UNKNOWN_CODE"), "حاول مرة أخرى."),
    ).toBe("حاول مرة أخرى.");
  });

  it("keeps backend messages in English mode", () => {
    document.documentElement.lang = "en";
    expect(
      errorMessage(new ApiError("Too many requests.", 429, "RATE_LIMITED"), "Try again."),
    ).toBe("Too many requests.");
  });
});
