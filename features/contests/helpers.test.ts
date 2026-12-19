import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import { contestDetailResponseSchema, contestsResponseSchema } from "@/lib/api/contracts";
import { contestErrorCopy } from "./helpers";
import { contestDetailFixture, contestSummaryFixture } from "@/test/fixtures/contests";

describe("contests contracts and helpers", () => {
  it("accepts documented list and detail envelopes", () => {
    expect(
      contestsResponseSchema.parse({
        handle: "tourist",
        contests: [contestSummaryFixture],
        nextCursor: null,
      }).contests,
    ).toHaveLength(1);
    expect(
      contestDetailResponseSchema.parse({
        handle: "tourist",
        contest: contestDetailFixture,
      }).contest.problems[0]?.problemIdentity,
    ).toBe("1900:A");
  });

  it("maps API error codes to localized copy keys", () => {
    expect(contestErrorCopy(new ApiError("x", 422, "CODEFORCES_HANDLE_REQUIRED"))).toEqual({
      titleKey: "errors.handleRequiredTitle",
      descriptionKey: "errors.handleRequiredDescription",
    });
    expect(contestErrorCopy(new ApiError("x", 504, "CODEFORCES_TIMEOUT"))).toEqual({
      titleKey: "errors.timeoutTitle",
      descriptionKey: "errors.timeoutDescription",
    });
    expect(contestErrorCopy(new ApiError("x", 404, "NOT_FOUND"))).toEqual({
      titleKey: "errors.profileNotFoundTitle",
      descriptionKey: "errors.profileNotFoundDescription",
    });
    expect(contestErrorCopy(new ApiError("x", 429, "RATE_LIMITED"))).toEqual({
      titleKey: "errors.rateLimitedTitle",
      descriptionKey: "errors.rateLimitedDescription",
    });
  });
});
