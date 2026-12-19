# Upsolve frontend MVP

This document defines the Next.js frontend's pages, backend contracts, local setup, and verification scope. The API remains owned by the sibling `../custom-code-force-backend` Express application. The other documents in this directory describe that backend; their `src/**` references are not frontend paths.

## Topology and local development

| Process | Local origin | Responsibility |
|---|---|---|
| Next.js | `http://localhost:3001` | Upsolve pages, forms, client-side streaming, and Recharts report rendering |
| Express | `http://localhost:8000` | `/api/v1` API, sessions, CSRF, analysis, and persistence |

The browser calls Express directly; no Next.js route-handler proxy is required. `NEXT_PUBLIC_API_BASE_URL` (including `/api/v1`) is required; there is no hardcoded localhost fallback. Copy `.env.example` to `.env.local` for a local backend, or set it to the deployed backend (`https://upsolve-backend.vercel.app/api/v1`) — deployed backend must allow the localhost origin via `CORS_ORIGINS`. For local development:

```dotenv
# upsolve-front-end
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1

# custom-code-force-backend
PORT=8000
FRONTEND_URL=http://localhost:3001
```

Start the sibling backend with `npm run dev`, then start this app from its root with `bun dev`. The configured frontend origin must match exactly, including scheme and port. Production uses the same direct-browser topology with deployment-specific origins and cookie settings; do not hard-code localhost.

Every API request uses `credentials: "include"`. CORS must allow credentials and the configured frontend origin. The `HttpOnly` `cfai.sid` cookie is the session credential, not a token stored in JavaScript. The Direction 07 HTML prototype's `localStorage` auth is demo behavior only, and its `CP Intelligence` label is prototype content; the product name is Upsolve.

## Page map

| Route | Access | Page and primary API contracts |
|---|---|---|
| `/` | Public | Direction 07 (**Editorial Brutalist**) landing page. Sign in and get-started actions open the shared auth modal in login or signup mode. |
| `/login` | Public deep link | Standalone login page using the same form and Zod schema as the modal. Submits `POST /auth/login` with `{identifier,password}`. |
| `/signup` | Public deep link | Standalone signup page using the same form and Zod schema as the modal. Submits `POST /auth/signup` with `{username,email,password}`. |
| `/verify-email` | Registration flow; directly loadable | Confirms `{email,code}` through `POST /auth/email-verifications/confirm` and offers resend through `POST /auth/email-verifications/resend`. Preserve the signup email when available; a direct visit must still allow email entry. |
| `/forgot-password` | Public | Requests a password-reset token through `POST /auth/password/forgot` with strict Zod email validation and success/error states. |
| `/reset-password` | Public | Consumes `{email,token,newPassword}` through `POST /auth/password/reset`; optional `?email=&token=` query prefill survives reload, confirms password match, and redirects to login on success. |
| `/auth/callback` | Public | Google OAuth callback landing (`status=success|linked|error&code=`): refreshes the session and redirects to `/dashboard`/`/settings`, or shows stable mapped errors with retry. |
| `/dashboard` | Authenticated | Combines the Codeforces handle form, analysis scope selector (full history, UTC date range, or 1–100 contest IDs passed as `selection`), inline analysis progress, and owned history. Creates analyses, consumes SSE, polls after disconnect, and uses cursor-based **Load more**. History supports URL-backed status/handle filters (`GET /analyses?status=&handle=`), inline **Confirm delete** / **Cancel** removal (`DELETE /analyses/:analysisId`), and multi-select **Delete selected** via `POST /analyses/bulk-delete`. Scoped analyses show a scope badge in history. |
| `/compare` | Authenticated | Compare two completed analyses for the same handle side by side (`GET /analyses/compare?baseId=&targetId=`): base/target summaries, deterministic scalar metric deltas by activity/performance/consistency, and topic/difficulty/language/rating-progression collection differences with an **Show unchanged** toggle. Selectors and URL query stay in sync; empty state when fewer than two completed analyses exist. |
| `/settings` | Authenticated | Account & security tab: profile fields, username availability, avatar upload/remove, preferences, sessions, security activity, password/email changes, email-OTP two-factor enable/confirm/disable (`/users/me/two-factor*`), linked Google accounts, export, deactivation/reactivation through `GET/PATCH /users/me`, `/users/username-available`, `/users/me/avatar`, `/users/me/preferences`, `/users/me/sessions`, `/users/me/activity`, `/users/me/export`, `/users/me/{password,email,deactivate,oauth-accounts}`, and `/auth/reactivate`. AI providers tab keeps BYOK keys via `GET /ai/settings`, `PUT/DELETE /ai/keys/:provider`, and `PUT /ai/preference`. `?tab=ai` deep-links directly to the AI providers tab; any other value opens the account tab. |
| `/reports/[analysisId]` | Authenticated owner | Loads `GET /analyses/:analysisId` and presents one comprehensive report from `fullContent`, including deterministic metrics, AI interpretations, and Recharts visualizations. Completed reports expose Markdown/CSV/PDF export and public share create/copy/revoke controls (`POST/DELETE /analyses/:analysisId/share`). |
| `/shared/[token]` | Public | Read-only shared completed report from `GET /shared/:token`; handles loading, not-found/revoked, and API error states without authentication. |
| `/login` / `/signup` | Public deep links | Standalone forms shared with the landing modal; include **Continue with Google** (`GET /auth/google`) and forgot-password link. Login handles email-OTP two-factor challenges (`POST /auth/login/two-factor`, resend) after `202 {twoFactorRequired,email}`. |
| `/admin` | Admin role | Read-only/management console: `GET/PATCH /admin/users*`, `POST .../deactivate|reactivate`, `DELETE .../sessions`, coach-link `PUT/DELETE`, `GET /admin/analyses*`, `GET /admin/audit-events`. |
| `/admin/analyses/[analysisId]` | Admin role | Scoped read-only report from `GET /admin/analyses/:analysisId` plus Markdown/CSV/PDF export. |
| `/coach` | Coach role | Assigned active students from `GET /coach/students` with cursor pagination. |
| `/coach/students/[studentId]` | Coach role | Scoped student profile from `GET /coach/students/:studentId` (email hidden), `GET .../analyses`, and `GET /contests?handle=` rows linked to shared contest analysis. |
| `/coach/students/[studentId]/analyses/[analysisId]` | Coach role | Scoped read-only report and Markdown/CSV/PDF export. |
| `/contests` | Authenticated | Saved profile handle or `?handle=` override; `GET /contests` list with summary metrics, window confidence badge, and cursor **Load more**. |
| `/contests/[contestId]` | Authenticated | `GET /contests/:contestId` full deterministic analysis: summary, missed opportunities, problem table, verdicts, timing, solve durations, and `windowSource` confidence. |
| `/training` | Authenticated (`AppHeader` + `RequireAuth`) | Active weekly training plan from `GET /training/plan`: handle, week, source report link, AI-summary fallback, last-synced status, progress ratio, weekly streak, recommended problem cards (external Codeforces link, rating/tags/reason, **Done**/**Skip**), regenerate plan (`POST /training/plan/regenerate`), **Sync now** (`POST /training/plan/sync`), and archived history summaries. Item updates use `PATCH /training/items/:itemId`. |

`/settings` also shows the account role and a **Coaches** section for `user` accounts backed by `GET /users/me/coaches`. Header navigation is role-aware and includes a **Training** link on authenticated app pages; wrong-role direct visits render a `403` forbidden panel linking to the account home.

Paths in the API column are relative to `/api/v1`. An analysis ID is a UUID. The backend returns not found for both missing and non-owned reports.

The MVP authentication sequence is **signup → verify email → login → dashboard**. Signup success leads to verification; successful verification leads to login; successful login establishes the cookie session and leads to the dashboard. Verification resend is part of this flow, not a separate account-recovery flow.

### Modal and deep links

- On `/`, the modal switches between login and signup without leaving the landing page. Both modes use the dedicated pages' form components and schemas; do not maintain a second set of validation rules.
- `/login` and `/signup` render those forms directly and survive reload, bookmarks, and shared links. They do not require a query parameter or a prior visit to `/`.
- Client validation mirrors the documented API constraints with Zod. The backend remains authoritative and its stable error envelope still needs display handling.
- Session-aware navigation uses `GET /users/me`; a `401 AUTH_REQUIRED` means the protected view must return to login. Logout uses `POST /auth/logout` with CSRF.

## Session, CSRF, and JSON conventions

1. Fetch `GET /auth/csrf` with credentials and read `data.csrfToken`. Keep the session-bound token available to the API client.
2. Send `X-CSRF-Token` on every unsafe method (`POST`, `PUT`, `PATCH`, `DELETE`), including signup, verification, login, logout, analysis creation, and retry. Login rotates the session ID while preserving this token.
3. Send `Accept: application/json` for JSON requests and `Content-Type: application/json` when a JSON body is present. Analysis creation and retry instead accept `text/event-stream`.
4. Read success data from `{ "data": ... }` and failures from `{ "error": { "code", "message", "details"? } }`. Preserve stable codes for auth, verification, retry, and rate-limit behavior; use those codes rather than HTTP status alone to drive error handling.
5. Let the browser manage `cfai.sid`. Do not replace it with a bearer token or treat a React Query cache as proof of a valid server session.

See [API_ENDPOINTS.md](API_ENDPOINTS.md) and [SECURITY.md](SECURITY.md) for validation limits, rate limits, cookie lifetimes, and deployment requirements.

## Dashboard analysis contract

### Create and stream

Submit `{codeforcesUsername}` to `POST /analyses` using `fetch()`, cookies, JSON, CSRF, and `Accept: text/event-stream`. Native `EventSource` is not used because this is a POST with headers and a body.

Parse `Response.body` incrementally; chunks may split events or contain several events. Handle `meta`, `progress`, `section`, `complete`, and `error` as defined in [SSE_PROTOCOL.md](SSE_PROTOCOL.md), and ignore heartbeat comments. Save `meta.analysisId` before later events so recovery does not depend on receiving `complete`.

- Render progress and validated sections inline on `/dashboard`; do not replace the page for each stage.
- `complete` is emitted only after the full report is committed. Open `/reports/[analysisId]` with that ID.
- A terminal SSE `error` includes `retryable`. Offer `POST /analyses/:analysisId/retry` only for failures marked `retryable: true`; do not retry every failure automatically.

### Disconnect, poll, and paginate

A browser disconnect closes SSE delivery only. It **does not cancel backend processing** and must not trigger a duplicate analysis creation. After losing a stream before a terminal event, poll `GET /analyses/:analysisId` with credentials until the owned analysis reaches `completed`, `failed`, or `cancelled`. This endpoint returns both terminal state and, when complete, `fullContent`; `/status` remains the backend's lightweight alternative. Use bounded polling that respects the documented read rate limit.

Explicit `POST /analyses/:analysisId/cancel` is a separate user action that aborts active work and persists `cancelled`. Closing a tab, aborting the local fetch reader, or unmounting a component is not an explicit cancellation request.

Load history through `GET /analyses?limit=20` and pass the returned `nextCursor` as `cursor` on **Load more**. Append the next page without duplicating IDs; `nextCursor: null` ends pagination. History items link to the same comprehensive report route.

## Report rendering

`GET /analyses/:analysisId` is the report page's source of truth. Render only a completed analysis's validated `fullContent`; pending, processing, failed, and cancelled records have no partial report. Use the versioned fields in [ANALYSIS_DATA_CONTRACT.md](ANALYSIS_DATA_CONTRACT.md), including `ratingProgression`, `topicStatistics`, `difficultyStatistics`, `consistencyMetrics`, `strengths`, `weaknesses`, and `interpretations`. Optional `topicStrengthMap` and `recommendedProblems` fields render as **Topic strength map** and **Problems to solve next** sections after evidence signals (section indexes 04 and 05, later sections shift accordingly). Legacy reports without them show a run-a-new-analysis empty state; new reports with empty arrays show neutral no-data copy. `topicStrengthMap` entries may include optional `recentSubmissionCount`, and `recommendedProblems` is capped at 6 entries with Codeforces HTTPS URLs.

Recharts renders chart data in the browser from this report. The backend `/visualizations` endpoint is available but is not required for the MVP report. There are no separate frontend routes for individual report sections.

## Training plan

The weekly training loop is deterministic and report-derived. Milestone 3 adds automatic problem-done sync from accepted Codeforces submissions after the plan's `createdAt`; skipped items stay skipped.

| Contract | Purpose |
|---|---|
| `GET /training/plan` | Active weekly plan (including `lastSyncedAt`) and archived history summaries. |
| `POST /training/plan/regenerate` | Replace the active weekly plan; sends CSRF. |
| `POST /training/plan/sync` | Idempotently mark matching pending items done from accepted Codeforces submissions; sends CSRF. Returns `{ data: TrainingPlanResult }`. |
| `PATCH /training/items/:itemId` | Update one item's status (**Done** / **Skip**); sends CSRF. Returns `{ data: TrainingPlanResult }`. |

- `/training` is protected by `AppHeader` and `RequireAuth`. It renders the active weekly plan with handle, week, source report link, AI summary with fallback copy when absent, last-synced status (localized timestamp or **Not synced yet**), progress ratio, weekly streak, and recommended problem cards (external Codeforces link, rating, tags, reason, **Done** / **Skip** actions).
- `lastSyncedAt` is nullable and optional in the frontend schema for safe rollout; treat a missing value as `null` (**Not synced yet**).
- Auto-sync runs once per active plan ID on mount/load and after regenerate with a per-plan duplicate guard; no plan means no sync. The cache update replaces items and stats, and a failed auto-sync must not block the header or items.
- **Sync now** is always available in the plan header (subject to mutation pending/disabled state). Show pending feedback on the button, and an inline `role="alert"` with **Retry sync** when sync fails.
- Skipped items are hidden from the current plan. Render loading, error, empty, and all-skipped states. Archived history summaries stay visible below the active plan.
- Regenerate is a guarded user action with its own pending/error feedback; do not regenerate automatically on load.
- `/dashboard` shows a next-action card with the next pending item, progress, and a CTA to `/training`. It handles loading, error, and all-done states; its empty state links to the dashboard analyze form.
- The owner report **Export PDF** action remains available on `/reports/[analysisId]`; `/training` does not change export behavior.

## AI provider keys (BYOK)

- Dashboard mounts a non-blocking `ByokPrompt`. When the authenticated user has zero saved AI credentials, show one Sonner toast per browser session (keyed in `sessionStorage` by `upsolve:byok-toast:<userId>`) explaining that the server default still works and offering **Add AI key**, which navigates to `/settings?tab=ai`. Loading or failed AI settings fetches show no toast.
- `RunAiPicker` links **Manage keys** to `/settings?tab=ai`. When no credentials are saved, it also shows a persistent inline hint beneath the selectors that the run uses the server default and a key can be added in Settings → AI.
- `/settings` reads `?tab=ai` on the server and passes `initialTab` to `SettingsScreen`; other values default to `account`. Manual tab buttons keep working.

## Google OAuth setup

Configure the OAuth 2.0 Web application client in Google Cloud Console with these exact values.

Authorized redirect URIs:

- Production: `https://upsolve.xyz/api/v1/auth/google/callback`
- Local: `http://localhost:3001/api/v1/auth/google/callback`
- Legacy/direct backend (keep during migration): `https://upsolve-backend.vercel.app/api/v1/auth/google/callback` and `http://localhost:8000/api/v1/auth/google/callback`

Authorized JavaScript origins:

- `https://upsolve.xyz`
- `https://upsolve-front-end.vercel.app`
- `http://localhost:3001`

Environment consistency:

- Backend production: `FRONTEND_URL=https://upsolve.xyz` and `GOOGLE_OAUTH_REDIRECT_URL=https://upsolve.xyz/api/v1/auth/google/callback`.
- Backend local `.env`: `FRONTEND_URL=http://localhost:3001` and `GOOGLE_OAUTH_REDIRECT_URL=http://localhost:3001/api/v1/auth/google/callback`.
- Frontend `.env.local`: `NEXT_PUBLIC_API_BASE_URL=/api/v1` and `API_PROXY_TARGET=https://upsolve-backend.vercel.app` (or local backend `http://localhost:8000`) — Next.js rewrites `/api/v1/*` to backend so session cookies are first-party on the frontend domain and browsers with third-party-cookie blocking work.
- `GOOGLE_OAUTH_CLIENT_SECRET` stays on the backend only; never expose the client secret to the frontend.

Chrome redirect flow: **Continue with Google** navigates the browser to `/api/v1/auth/google` (proxied to the backend); the backend redirects to Google, and Google returns to the exact same-origin `redirect_uri` (`/api/v1/auth/google/callback`, proxied through Next.js). The backend completes login, sets a first-party session cookie, and redirects to `FRONTEND_URL/auth/callback?status=...`; the frontend callback refreshes the session and routes to `/dashboard` or `/settings`. Production check: confirm `https://upsolve.xyz/api/v1/auth/google/callback` is listed above, then sign in from `https://upsolve.xyz`. Local check: run Express on `8000` and Next on `3001` with matching env values, then sign in from `http://localhost:3001`. `redirect_uri_mismatch` means the callback URI is not an exact Google Console match; login loops usually mean cookie/session origin mismatch or `FRONTEND_URL` mismatch.

## MVP boundary

Backend priorities describe available capabilities, not a requirement to ship every backend feature as a frontend page. This MVP includes local signup, verification and resend, login/logout, session-aware dashboard/history, analysis creation/recovery/retry, and the full report.

Implemented beyond the original MVP: **Google OAuth, password reset, email-OTP two-factor authentication, profile editing, account/analysis deletion, report sharing, public shared report page, history filters, and PDF export UI**. Backend two-factor, cache, PDF, Redis rate-limit store, and tracing contracts live in the sibling backend docs.

## Verification approach

- Keep the backend Jest suites and their recorded evidence in [TEST_REPORT.md](TEST_REPORT.md); this documentation change does not add a new backend runtime result.
- Use **Vitest** for focused frontend unit/component coverage: shared Zod schemas, API envelopes and CSRF headers, incremental SSE chunk parsing, disconnect-to-poll transitions, retryable-only actions, cursor pagination, and report-data mapping.
- Use **Playwright browser smoke tests** for the critical browser path: landing modal and direct auth URLs; signup, verification/resend, login, and dashboard; handle submission with inline progress; disconnect followed by polling rather than cancellation; **Load more**; and one Recharts report. Include modal keyboard/focus behavior and protected-route session restoration.
- Run smoke tests with Next on 3001 and Express on 3000, or against controlled API responses that preserve the same cookie/CORS/CSRF contracts. Do not treat component tests as proof of cross-origin browser behavior.

This is a focused smoke layer, not a full frontend end-to-end suite yet. Record commands and outcomes when those tests run; none are claimed by this document.
