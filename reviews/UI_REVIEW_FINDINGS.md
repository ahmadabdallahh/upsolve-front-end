# Upsolve frontend — UI review findings

Review date: 2026-12-16. Scope: existing UI in `app/`, `components/`, `features/`, `lib/`. No code was changed.

Severity key: **Required** = must fix; **Optional** = worth fixing; **Nit** = minor; **FYI** = context only.

## Required

### R1 — Retry offered for failures that cannot be retried
`features/analysis/use-analysis-stream.ts:208-219`

When a disconnected analysis poll returns `failed` or `cancelled`, the failure object hard-codes `retryable: true`. The backend rejects non-retryable retries with `409 ANALYSIS_NOT_RETRYABLE` (`docs/API_ENDPOINTS.md:345`), so the UI offers an action that always fails.
**Fix:** derive `retryable` from `pollData.errorCode` or the documented contract; gate the Retry button on that value.

### R2 — Every API error from stream setup is treated as retryable
`features/analysis/stream.ts:199-202`

`toStreamFailure` returns `retryable: true` for every `ApiError`, including `401 AUTH_REQUIRED`, `403 CSRF_INVALID`, `409 IDEMPOTENCY_CONFLICT`, and `422 VALIDATION_ERROR`. These need user action or different data, not a blind retry.
**Fix:** map stable error codes to `retryable`; keep network/5xx errors retryable.

### R3 — Mid-page session expiry leaves the report page stuck
`features/report/components/report-view.tsx:27-29` with `features/auth/components/require-auth.tsx:14-22`

A `401` from `GET /analyses/:id` renders `<PageSkeleton label="Checking session" />` indefinitely. `RequireAuth` checks the session only on mount and `useSessionQuery` has no interval or refetch on report 401, so nothing clears the skeleton or redirects to `/login`, contrary to `docs/FRONTEND.md:47`.
**Fix:** refetch the session on a 401 report response and redirect to `/login`, or render a visible session-expired state with a retry action.

### R4 — Mobile menu overlay has no dialog semantics or focus containment
`features/landing/landing-header.tsx:74-103`

The open menu is a plain `<div>` with `aria-label` (ignored on a generic element), no `role="dialog"`/`aria-modal`, no focus trap, and no `inert` on background content. Body scroll is locked, but keyboard focus can leave the menu and reach visually hidden page content. Escape closes it without restoring focus to the menu button.
**Fix:** use `<dialog>` or `role="dialog"` with `aria-modal`, trap focus, mark page content inert while open, and restore focus to `#menu-btn` on close.

### R5 — Production build silently falls back to localhost API
`lib/api/client.ts:4,29`

`DEFAULT_API_BASE_URL = "http://localhost:3000/api/v1"` is used whenever `NEXT_PUBLIC_API_BASE_URL` is unset. `docs/FRONTEND.md:23` explicitly says not to hard-code localhost; a missing production env var sends all requests to localhost with no visible error.
**Fix:** require the env var outside development and fail fast when it is absent.

## Optional

### O1 — Auth tabs point `aria-controls` at panels that do not exist
`features/auth/components/auth-dialog.tsx:100,113,123`

Only the active panel is rendered, but the inactive tab still references `auth-panel-login` or `auth-panel-signup`. Assistive tech follows a reference to a missing element.
**Fix:** render both panels and hide the inactive one, or use one stable panel id for both tabs.

### O2 — Duplicate analysis creation is possible before the button disables
`features/analysis/use-analysis-stream.ts:144-149` with `features/analysis/components/handle-form.tsx:49`

`start()` creates a new idempotency key on every call. Two submits in the same tick use different keys, so backend deduplication cannot merge them.
**Fix:** reuse the in-flight key or guard `runStream` with a synchronous ref.

### O3 — Poll-error retry timer may not reschedule
`features/analysis/use-analysis-stream.ts:223-229`

The effect depends on `pollIsError` only. If TanStack Query v5 keeps `status === "error"` during `refetch`, the timer is scheduled once and the "retrying automatically" copy in `features/analysis/components/analysis-progress.tsx:93` becomes false.
**Fix:** depend on `poll.error`/`dataUpdatedAt` or use an explicit capped counter with backoff.

### O4 — Stream reader is not cancelled on early completion
`lib/api/sse.ts:76-105`

`readAnalysisStream` does not call `reader.cancel()` or `releaseLock()` in a `finally` block when the consumer stops early on `complete`/`error`, leaving the body reader locked until GC.
**Fix:** wrap the read loop in `try/finally` and cancel the reader on early termination.

### O5 — Rating chart X axis uses non-unique labels
`features/report/components/rating-chart.tsx:62-69`

`XAxis dataKey="dateLabel"` uses values like "Jan 1, 26". Two contests on the same UTC date collapse into one category and collide.
**Fix:** key the axis on `timestamp` or `contestId` and derive the label with `tickFormatter`.

### O6 — Metric grid border rule misses the second column at large widths
`features/report/components/report-metrics.tsx:118-122`

At `lg`, the `3n` rule replaces the `2n` rule, so the second and fifth cards have no left divider while other columns do.
**Fix:** apply the left border to `nth-child(n+2)` at `sm` and remove it only for `3n+1` at `lg`.

### O7 — Placeholder links presented as real navigation
`features/landing/landing-footer.tsx:37,45,51`

"Contact" points to `#v7-about` (the footer itself) and the GitHub link has `aria-label="GitHub repository placeholder"` with `href="#v7"` (page top).
**Fix:** supply real destinations or remove the links until available.

### O8 — Marquee topics are hidden from assistive technology
`features/landing/marquee.tsx:28-30`

`aria-label="Tracked topics"` sits on a generic `<div>` with no role, while the visible topic track is `aria-hidden`. No topic text is exposed.
**Fix:** add a labelled list role or a visually hidden list of topics.

### O9 — Test coverage gaps against `docs/FRONTEND.md:94-95`
`features/auth/components/auth-dialog.tsx`, `features/analysis/use-analysis-stream.ts`, `features/report/components/rating-chart.tsx`, `features/analysis/components/analysis-history.tsx`, `features/report/helpers.test.ts`

No test exercises dialog focus/Escape/arrow-tab behavior, disconnect-to-poll transitions, retryable-only actions, chart rendering with empty data, a report route smoke, or overlapping-page ID deduplication. Helpers tests cover only `formatPercentagePointDifference`.
**Fix:** add the focused Vitest/RTL cases listed in the verification document.

### O10 — Design-token drift and hardcoded visual values
`components/ui/button.tsx:9-12,15`, `components/theme-toggle.tsx:21`, `features/auth/auth.css:21,254`, `design-system/design-system.md:45,49`, `app/globals.css:12,20`

Hard shadows use `4px 4px 0` and `12px 12px 0` instead of the canonical 8px hard-shadow token. The design doc names `--text2`/`--shadow-hard` while the CSS implements `--text-2`/`--shadow-color`. The `danger` button variant uses `text-white` rather than a token.
**Fix:** align token names across doc and CSS, express shadows through tokens, and add an `--on-danger` token.

### O11 — All-caps and arbitrary-size rules dominate the static review
`21st review` reported 98 `copy-no-all-caps` and 56 `typography-arbitrary-size` findings in app code. Most are deliberate Direction 07 styling, but the volume makes real drift hard to see.
**Fix:** add a project-specific rule exemption for deliberate display/eyebrow styles, then re-run the review.

## Nit

- `components/ui/skeleton.tsx:9-10` — `aria-label` on `role="status"` plus an sr-only span announces the label twice. Keep one.
- `features/landing/features-section.tsx:28`, `steps-section.tsx:27`, `cta-section.tsx:7` — `data-reveal` is never read by `use-landing-motion.ts`. Remove or wire it up.
- `features/report/components/report-provenance.tsx:43` — shows two analysis-window rows that the backend schema forces to be identical.
- `features/report/components/report-header.tsx:47` — `formatDate` uses local time while charts and the data contract use UTC. Pass `timeZone: "UTC"`.
- `features/report/components/report-recommendations.tsx:72` — `<code key={path}>` uses an array value with no uniqueness guarantee. Use `${path}-${index}`.
- `features/report/components/report-view.tsx:32-40` — error state starts at `<h2>` with no `<h1>` on the page.
- `features/report/components/rating-chart.tsx:55`, `rate-bar-chart.tsx:54` — `role="img"` on the wrapper hides Recharts' `accessibilityLayer` children; keep the details table as the documented alternative.
- `features/report/helpers.ts:30-53` — `toRateBarDatum` clamps rates to [0,1], but `mapTopicBars`/`mapDifficultyBars` overwrite the clamped fields with raw values. Remove the dead clamp or the overrides.
- `lib/api/query-keys.ts:5`, `lib/api/contracts.ts:211-221` — `queryKeys.analysisStatus`, `analysisStatusResponseSchema`, and `AnalysisStatusView` have no callers. Delete them.

## FYI — checked, not a defect

- `components/ui/text-field.tsx:34` — `21st review` reports `focus-outline-none` as an error. The same class string includes `focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]`, and the global `:focus-visible` rule is intact. Focus is visibly indicated; no change needed.
