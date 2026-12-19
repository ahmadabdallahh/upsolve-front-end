import type { AnalysisSelection } from "@/lib/api/contracts";

export type ScopeMode = "full" | "dateRange" | "contestIds";

export interface ScopeFormState {
  mode: ScopeMode;
  from: string;
  to: string;
  contestIds: string;
}

export const EMPTY_SCOPE_FORM: ScopeFormState = {
  mode: "full",
  from: "",
  to: "",
  contestIds: "",
};

export type ScopeErrorCode =
  | "dateRequired"
  | "invalidDate"
  | "rangeOrder"
  | "contestsRequired"
  | "contestInvalid"
  | "contestTooMany";

export interface ScopeErrors {
  from?: ScopeErrorCode;
  to?: ScopeErrorCode;
  contestIds?: ScopeErrorCode;
}

export interface ScopeValidation {
  selection: AnalysisSelection | null;
  errors: ScopeErrors;
  valid: boolean;
}

function isRealCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function validateScopeForm(state: ScopeFormState): ScopeValidation {
  const errors: ScopeErrors = {};

  if (state.mode === "dateRange") {
    const from = state.from.trim();
    const to = state.to.trim();
    if (!from) errors.from = "dateRequired";
    else if (!isRealCalendarDate(from)) errors.from = "invalidDate";
    if (!to) errors.to = "dateRequired";
    else if (!isRealCalendarDate(to)) errors.to = "invalidDate";
    if (!errors.from && !errors.to && from > to) errors.to = "rangeOrder";
    const valid = Object.keys(errors).length === 0;
    return {
      selection: valid ? { dateRange: { from, to } } : null,
      errors,
      valid,
    };
  }

  if (state.mode === "contestIds") {
    const raw = state.contestIds.trim();
    if (!raw) {
      errors.contestIds = "contestsRequired";
    } else {
      const tokens = raw.split(/[\s,]+/).filter(Boolean);
      const ids: number[] = [];
      for (const token of tokens) {
        const parsed = Number(token);
        if (!/^\d+$/.test(token) || !Number.isSafeInteger(parsed) || parsed <= 0) {
          errors.contestIds = "contestInvalid";
          break;
        }
        ids.push(parsed);
      }
      if (!errors.contestIds) {
        const unique = [...new Set(ids)].sort((left, right) => left - right);
        if (unique.length > 100) errors.contestIds = "contestTooMany";
        else {
          return {
            selection: { contestIds: unique },
            errors,
            valid: true,
          };
        }
      }
    }
    return { selection: null, errors, valid: false };
  }

  return { selection: null, errors, valid: true };
}
