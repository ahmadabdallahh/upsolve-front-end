# UI review — fixes applied

Date: 2026-12-16. Follow-up to `reviews/UI_REVIEW_FINDINGS.md` (committed in `b3fe359`).

## Fixed

### Required

| ID | Fix | Files |
|---|---|---|
| R1 | Poll-derived failures now compute `retryable` from the stable error code via one shared helper. | `features/analysis/retryable.ts`, `features/analysis/use-analysis-stream.ts` |
| R2 | `toStreamFailure` uses `isRetryableCode`; auth/CSRF/validation/conflict/not-found codes are not retryable, rate limit needs `Retry-After`, network/5xx stay retryable. | `features/analysis/stream.ts`, `features/analysis/retryable.ts` |
| R3 | Report 401 refetches the session and redirects to `/login` with a short "Redirecting to login" state. | `features/report/components/report-view.tsx` |
| R4 | Mobile menu is now a modal dialog with first-link focus, Tab trap, header/main/footer `inert` while open, Escape close, and focus restore to the menu button. | `features/landing/landing-header.tsx` |
| R5 | `apiUrl` throws in production when `NEXT_PUBLIC_API_BASE_URL` is missing; localhost fallback remains for dev/test. | `lib/api/client.ts`, `lib/api/client.test.ts` |

### Optional

| ID | Fix | Files |
|---|---|---|
| O1 | Both tabs point `aria-controls` at the single rendered `auth-panel`; arrow-key focus is preserved after the mode switch. | `features/auth/components/auth-dialog.tsx` |
| O2 | `start()` reuses the in-flight idempotency key until the run terminates or resets. | `features/analysis/use-analysis-stream.ts` |
| O3 | Poll-error retries self-reschedule at a 3s cadence instead of depending on react-query status transitions. | `features/analysis/use-analysis-stream.ts` |
| O4 | SSE reader cancels and releases its lock in `finally` on early termination. | `lib/api/sse.ts` |
| O5 | Rating chart X axis keys on `contestId` and formats labels through `tickFormatter`. | `features/report/components/rating-chart.tsx` |
| O6 | Metric grid applies the left rule to `n+2` at `sm` and removes it only for `3n+1` at `lg`. | `features/report/components/report-metrics.tsx` |
| O7 | Removed placeholder Contact and GitHub footer links; footer grid changed to three columns. | `features/landing/landing-footer.tsx`, `features/landing/landing.css` |
| O8 | Marquee exposes a visually hidden labelled topic list; visible track stays `aria-hidden`. | `features/landing/marquee.tsx` |
| O9 | Added tests for auth dialog keyboard/focus, hook disconnect-to-poll and retryable gating and idempotency, empty chart/table fallbacks, helper formatters, and production API URL. | `features/auth/components/auth-dialog.test.tsx`, `features/analysis/use-analysis-stream.test.tsx`, `features/report/components/charts.test.tsx`, `features/report/helpers.test.ts`, `lib/api/client.test.ts`, `features/analysis/stream.test.ts` |
| O10 | Added `--text2` and `--shadow-hard` aliases to match `design-system/design-system.md`, plus a theme-aware `--on-danger` token used by the danger button. Button hover shadows stay 4px and modal shadows 12px because Direction 07 specifies those values for those components. | `app/globals.css`, `components/ui/button.tsx` |

### Nit

- `components/ui/skeleton.tsx` — removed duplicate sr-only label; kept `--elev` blocks.
- `features/landing/{features,steps,cta}-section.tsx` — removed unused `data-reveal`.
- `features/report/components/report-provenance.tsx` — one window row when metadata and report windows match.
- `features/report/components/report-header.tsx` — analysis window formatted in UTC.
- `features/report/components/report-recommendations.tsx` — keyed evidence paths by path and index.
- `features/report/components/report-view.tsx` — added sr-only `<h1>` to the error state.
- `features/report/components/{rating,rate-bar}-chart.tsx` — removed `role="img"` wrapper so Recharts `accessibilityLayer` is exposed; details table remains.
- `features/report/helpers.ts` — removed clamp overrides that undid `toRateBarDatum`.
- `lib/api/query-keys.ts`, `lib/api/contracts.ts` — deleted unused `analysisStatus` key, `analysisStatusResponseSchema`, and `AnalysisStatusView`.
- FYI `components/ui/text-field.tsx` — unchanged; `focus:ring-2` already proves focus visibility.

## Still open

- O11: `21st review` still reports 98 `copy-no-all-caps` and 56 `typography-arbitrary-size` suggestions in app code. They are mostly intentional Direction 07 style; needs a project rule exemption in tool config, not a code fix. Re-run after fixes: 1 error (the same false-positive `focus-outline-none`), 59 warnings, 223 suggestions.
- O9 remainder: no full Playwright smoke of `/reports/[analysisId]` yet; chart geometry is only checked in jsdom and statically.
- Report `401` redirect and live SSE/poll behavior were unit-tested but not browser-exercised because the backend on port 3000 was down.

## Verification

| Check | Result |
|---|---|
| `bun run typecheck` | pass |
| `bun run test` | 11 files, 68 tests pass |
| `bun run lint` | pass |
| `bun run build` | pass, 9 static pages |
| Browser round `20261216T191759Z-2c9391` | mobile menu dialog/name/focus trap/inert/restore verified; auth dialog opens with stable `auth-panel` controls |

Browser round artifacts live under `.agent-review/` (gitignored). Nearby commits `5041958` and `d87de54` (OTP form and skeleton token) were preserved.
