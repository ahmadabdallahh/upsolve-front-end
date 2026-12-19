import { describe, expect, it } from "vitest";
import { stripQueryParams } from "./url";

describe("stripQueryParams", () => {
  it("removes sensitive params while preserving other params and hash", () => {
    window.history.replaceState(
      null,
      "",
      "/reset-password?email=a%40b.com&token=secret&next=1#top",
    );

    stripQueryParams(["email", "token"]);

    expect(window.location.pathname).toBe("/reset-password");
    expect(window.location.search).toBe("?next=1");
    expect(window.location.hash).toBe("#top");
  });

  it("leaves the URL unchanged when params are absent", () => {
    window.history.replaceState(null, "", "/auth/callback?status=success");
    stripQueryParams(["email", "challengeToken"]);
    expect(window.location.search).toBe("?status=success");
  });
});
