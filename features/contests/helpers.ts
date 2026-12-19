import { ApiError } from "@/lib/api/client";

export interface ContestErrorCopy {
  titleKey: string;
  descriptionKey: string;
}

export function contestErrorCopy(error: unknown): ContestErrorCopy {
  if (!(error instanceof ApiError)) {
    return { titleKey: "errors.loadTitle", descriptionKey: "errors.loadDescription" };
  }
  switch (error.code) {
    case "CODEFORCES_HANDLE_REQUIRED":
      return {
        titleKey: "errors.handleRequiredTitle",
        descriptionKey: "errors.handleRequiredDescription",
      };
    case "CODEFORCES_INVALID_HANDLE":
    case "VALIDATION_ERROR":
      return {
        titleKey: "errors.invalidHandleTitle",
        descriptionKey: "errors.invalidHandleDescription",
      };
    case "CODEFORCES_PROFILE_NOT_FOUND":
      return {
        titleKey: "errors.profileNotFoundTitle",
        descriptionKey: "errors.profileNotFoundDescription",
      };
    case "CONTEST_NOT_FOUND":
      return {
        titleKey: "errors.contestNotFoundTitle",
        descriptionKey: "errors.contestNotFoundDescription",
      };
    case "CODEFORCES_HISTORY_LIMIT_EXCEEDED":
      return {
        titleKey: "errors.historyLimitTitle",
        descriptionKey: "errors.historyLimitDescription",
      };
    case "CODEFORCES_BUSY":
      return { titleKey: "errors.busyTitle", descriptionKey: "errors.busyDescription" };
    case "CODEFORCES_TIMEOUT":
      return { titleKey: "errors.timeoutTitle", descriptionKey: "errors.timeoutDescription" };
    case "CONFLICTING_SUBMISSION_ID":
      return {
        titleKey: "errors.conflictingTitle",
        descriptionKey: "errors.conflictingDescription",
      };
    case "CODEFORCES_UNAVAILABLE":
    case "CODEFORCES_HTTP_ERROR":
    case "CODEFORCES_INVALID_RESPONSE":
    case "CODEFORCES_RESPONSE_TOO_LARGE":
      return { titleKey: "errors.upstreamTitle", descriptionKey: "errors.upstreamDescription" };
    case "RATE_LIMITED":
      return {
        titleKey: "errors.rateLimitedTitle",
        descriptionKey: "errors.rateLimitedDescription",
      };
    default:
      if (error.status === 404) {
        return {
          titleKey: "errors.profileNotFoundTitle",
          descriptionKey: "errors.profileNotFoundDescription",
        };
      }
      if (error.status === 429) {
        return {
          titleKey: "errors.rateLimitedTitle",
          descriptionKey: "errors.rateLimitedDescription",
        };
      }
      if (error.status === 503) {
        return { titleKey: "errors.busyTitle", descriptionKey: "errors.busyDescription" };
      }
      if (error.status === 504) {
        return { titleKey: "errors.timeoutTitle", descriptionKey: "errors.timeoutDescription" };
      }
      return { titleKey: "errors.loadTitle", descriptionKey: "errors.loadDescription" };
  }
}
