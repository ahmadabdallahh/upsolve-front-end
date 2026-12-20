import { afterEach, describe, expect, it } from "vitest";
import { applyLanguage, languageCookie, LANGUAGE_STORAGE_KEY } from "./language";

describe("language cookie", () => {
  afterEach(() => {
    document.cookie = `${LANGUAGE_STORAGE_KEY}=; path=/; max-age=0`;
    localStorage.clear();
  });

  it("omits Secure on http and adds it on https", () => {
    expect(languageCookie("ar", false)).toBe("language=ar; path=/; max-age=31536000; SameSite=Lax");
    expect(languageCookie("en", true)).toBe(
      "language=en; path=/; max-age=31536000; SameSite=Lax; Secure",
    );
  });

  it("applyLanguage writes the cookie using current protocol", () => {
    applyLanguage("ar");
    expect(document.cookie).toContain("language=ar");
    expect(document.cookie).not.toContain("Secure");
  });
});
