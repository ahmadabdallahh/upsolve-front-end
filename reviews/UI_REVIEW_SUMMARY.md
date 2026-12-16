# UI review and test — summary

Date: 2026-12-16. Working tree was clean; nothing was changed in the app.

## What was reviewed

Public landing page, auth modal and deep links (`/login`, `/signup`, `/verify-email`), dashboard and analysis flow, report route with Recharts, shared UI primitives, CSS tokens, and API/SSE helpers.

## Tooling used

- `code-review-and-quality` — five-axis review split into three read-only lanes (landing/auth, dashboard/analysis, report/charts); high-severity claims were re-checked against source before being written down.
- `21st-ui-review` — deterministic static review via `npx -y @21st-dev/cli@latest review . --json`.
- `ui-review-loop` — recorded browser round with DOM timeline; review site opened for the operator.
- `egm-review` — artifact-first delivery and adversarial stress test of the findings, recorded below.

## Verification commands

| Command | Result |
|---|---|
| `bun run typecheck` | pass |
| `bun run test` | 8 files, 48 tests pass |
| `bun run lint` | pass (no output) |
| `bun run build` | pass; 9 static pages generated |

## Browser evidence

Round: `20261216T190229Z-21aefc`
Review site: http://127.0.0.1:39703/zbNW6a63T0Q3ECGOzg8OvwSn/

Checks performed against the running Next.js app on port 3001:

| Check | Result |
|---|---|
| Landing page tree, nav, hero, footer | rendered; footer contains placeholder links (O7) |
| Auth modal via "Log in" and "Get started" | opens with `role="dialog"`, `aria-modal`, first input focused |
| Escape closes modal | yes |
| Focus after closing "Get started" modal | returned to trigger link — correct |
| Tab order in login form | identifier → password → show-password button |
| Direct `/login`, `/signup`, `/verify-email` loads | no alerts on first render; expected fields and autocomplete present |
| 375x812 viewport | `scrollWidth === innerWidth === 375`; no overflowing links/buttons found |
| Theme toggle | `data-theme` changed from dark to light |

Not exercised live: authenticated dashboard, SSE streaming, history pagination, and report rendering. The sibling Express API on port 3000 was down during the review; those paths were reviewed statically only.

## Stress test of these findings

Written in plain language, following the adversarial-review rule: each claim below is the strongest reason it may be wrong.

- R1/R2 are certain as code facts, but their user impact depends on backend behavior. If the backend always marks terminal analysis failures retryable, Retry works today; the bug appears only for a non-retryable code. The backend schema was checked through documentation, not executed.
- R3 needs a session to expire while the report page stays open. On a fresh load, `RequireAuth` redirects correctly. The defect is the mid-page case plus the absence of any session refetch on report 401.
- R4 is derived from code, not confirmed with a screen reader. The overlay is a `div`; whether focus actually escapes depends on the browser and on what is rendered behind it. Treat it as a strong lead, not a measured defect.
- O3 depends on TanStack Query v5 refetch internals. If `status` leaves `"error"` during a refetch, the timer reschedules and the finding is moot.
- O5 needs two contests on the same UTC date to collide. The backend contract allows it, but it may be rare in practice.
- R5 is a deliberate convenience for local development. It becomes a defect only when a production deploy forgets the env var; the rule comes from `docs/FRONTEND.md:23`.
- The static review's only error (`focus-outline-none`) is a false positive: `focus:ring-2` is present on the same element. It is recorded as FYI, not a defect.
- One review lane reported that `node_modules` was absent. That was wrong — typecheck, tests, lint, and build all ran. Lane outputs were treated as leads and the high-severity items were verified directly.

## Reports

- `reviews/UI_REVIEW_FINDINGS.md` — all issues, ordered by severity, with file and line.
- `reviews/UI_REVIEW_21ST_STATIC.md` — deterministic static review output summary.
- `reviews/UI_REVIEW_SUMMARY.md` — this file.
