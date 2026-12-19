# Routes & Screens — Upsolve

Direction 07 supplies the visual contract for every route. Reuse its tokens, 12-column grid, type scale, hard borders, square controls, and dark/light theme. `kinetic.html` remains historical and does not define another app shell.

## Route map

| Route | Access | Required composition |
|---|---|---|
| `/` | Public | Direction 07 landing page with shared login/signup auth modal |
| `/login` | Public deep link | Standalone login card using the modal's form and schema |
| `/signup` | Public deep link | Standalone signup card using the modal's form and schema |
| `/verify-email` | Registration flow; directly loadable | Email + six-digit code, confirm, resend, and login handoff |
| `/forgot-password` | Public | Email form requesting one-time password reset token |
| `/reset-password` | Public | Email + token + new password (query prefill supported), redirects to `/login` on success |
| `/auth/callback` | Public | Google OAuth callback landing (`success`, `linked`, `two_factor`, `error`) |
| `/dashboard` | Authenticated, verified | Codeforces handle form, inline SSE analysis, and owned history with status/handle filters |
| `/reports/[analysisId]` | Authenticated owner | Record status, export/share actions, and one comprehensive report from `fullContent` |
| `/shared/[token]` | Public | Read-only shared completed report |
| `/admin` | Admin role | Users/roles/status/sessions, coach links, read-only analyses, and audit events |
| `/admin/analyses/[analysisId]` | Admin role | Scoped read-only report plus Markdown/CSV/PDF export |
| `/coach` | Coach role | Active verified assigned students with cursor pagination |
| `/coach/students/[studentId]` | Coach role | Student profile (email hidden), analysis history, contest history |
| `/coach/students/[studentId]/analyses/[analysisId]` | Coach role | Scoped read-only report plus Markdown/CSV/PDF export |
| `/contests` | Authenticated | Rated contest history, handle override, missed-opportunity summary, window confidence |
| `/contests/[contestId]` | Authenticated | Full deterministic contest analysis and problem breakdown |
| `/training` | Authenticated, verified | Active weekly training plan with progress, streak, recommended problem cards (**Done**/**Skip**), regenerate control, and archived history summaries |

Protected views resolve `GET /users/me`; `401 AUTH_REQUIRED` returns to `/login`. Preserve the intended report URL through login when possible. Missing and non-owned analysis IDs both render the not-found state.

## Shared frame

- Keep the 64px landing header; use 58px below 800px. App pages use the same Upsolve brand, theme toggle, square controls, and `max-width:1280px` container.
- Use one `<main>` and one `<h1>` per route. Keep Skip to content, visible focus, and the manual dark/light toggle on public and app pages.
- Standalone auth screens center the existing `460px`-maximum auth card without the landing page's GSAP effects. Include a plain brand link back to `/` and a link to the other auth route.
- Dashboard and report content stack full-width sections on narrow screens. Tables may scroll horizontally; the page itself must not gain horizontal overflow.
- AppHeader on authenticated app pages includes a **Training** link to `/training`. Owner reports keep the **Export PDF** action on `/reports/[analysisId]`.

## `/`, `/login`, and `/signup`

On `/`, Sign In and Get Started open the existing accessible modal in the requested tab. Switching tabs preserves the landing URL. Dedicated routes render the same forms directly, work after reload, and do not require modal state or a query parameter.

Use shared Zod schemas and the same field/error components in both presentations. The backend remains authoritative; client validation does not replace its error envelope.

| Field | Contract |
|---|---|
| Login identifier | Required trimmed username **or** email, maximum 254 characters; `autocomplete="username"` |
| Login password | Required, maximum 72 UTF-8 bytes; `autocomplete="current-password"` |
| Signup username | 3–32 letters, digits, or underscores; trimmed and normalized to lowercase; `autocomplete="username"` |
| Signup email | Valid email, maximum 254 characters; normalized to lowercase |
| Signup password | 12–72 UTF-8 **bytes**, not JavaScript character count; `autocomplete="new-password"` |
| Confirm password | Client-only equality check; never include it in the signup request or persisted account |

Signup posts only `{username,email,password}`; login posts `{identifier,password}`. Production sequence is **signup → verify email → login → dashboard**. Signup success leads to verification, not an authenticated dashboard.

Terms and Remember me are outside this MVP. Password recovery and Google login are implemented: `/login` links to `/forgot-password`, `/reset-password` consumes `{email,token,newPassword}`, Google buttons redirect via `GET /auth/google`, and `/auth/callback` handles success/linked/two_factor/error states. Email-OTP two-factor is supported during login and in Settings; Google-only/linked Google sign-in also requires the email OTP challenge. The HTML prototype keeps local demo signup/login and explicitly notes that demo signup signs in immediately.

## `/verify-email`

- Heading: **Verify your email**. Explain that the six-digit code was sent to the signup email without revealing whether another address is registered.
- Preserve and prefill the signup email when available. A direct visit still shows an editable email field; no prior signup state is required.
- Use one code input: `inputmode="numeric"`, `autocomplete="one-time-code"`, exactly six decimal digits. A single input avoids six separate focus targets.
- Primary action **Verify email** submits `{email,code}`. Success shows **Email verified. You can now log in.** and a prominent `/login` action.
- Secondary action **Resend code** submits `{email}` and shows its own Loader2/action label, generic accepted message, and cooldown/rate-limit feedback. Keep the code and email values after a resend.
- Invalid code, expired/already-used code, validation, network, and rate-limit errors appear inline beside the actions. Do not expose account existence through variant copy.

## `/dashboard`

Order the content so the current task never displaces history:

1. **Page heading and account/session actions.** Upsolve brand, Dashboard heading, theme toggle, and Logout.
2. **Analyze handle panel.** One Codeforces handle field and Analyze submit action. Accept 3–24 letters, digits, underscores, or hyphens. Omit the submitted handle only when a saved profile handle is available.
3. **Inline analysis region.** Connection/status message, labeled progress bar, current pipeline stage, percentage, and validated section previews. This region appears below the form rather than in a modal or toast-only flow.
4. **Analysis history.** Newest-first owned records with handle, created date, status, and report link. Initial page is 20 records; a cursor-backed **Load more** control appends subsequent pages.

Creating an analysis disables duplicate submission and retains the entered handle. Save `meta.analysisId` immediately. Render `progress` and `section` events in place; `complete` links to `/reports/[analysisId]`. A terminal SSE error exposes Retry only when `retryable: true`.

The detailed stages, disconnect-to-poll behavior, statuses, pagination, and feedback states are in `states.md`.

Above the analyze panel, render the training next-action card from `GET /training/plan`: next pending item, progress ratio, and a CTA to `/training`. Handle loading, error, and all-done states; when there is no active plan, the empty state links to the dashboard analyze form.

## `/training`

Protected by `AppHeader` and `RequireAuth`; header nav shows **Training** on authenticated app pages.

1. **Active weekly plan.** Handle, week, source report link, AI summary with fallback copy when absent, progress ratio, weekly streak, and archived history summaries below.
2. **Recommended problem cards.** Codeforces external link, title, rating, tags, and reason. **Done** and **Skip** actions call `PATCH /training/items/:itemId` with CSRF; skipped items disappear from the current plan.
3. **Regenerate control.** Explicit user action calling `POST /training/plan/regenerate` with CSRF; never runs automatically.

Show loading, error, empty, and all-skipped states. Archived history summaries remain available. Owner report PDF export on `/reports/[analysisId]` is unchanged. Automatic solve-detection sync is not implemented (M3); progress comes only from explicit actions.

## `/reports/[analysisId]`

`GET /analyses/:analysisId` is the source of truth. Show handle, created/completed dates, analysis ID in mono metadata, and a Back to dashboard action.

- **Pending / processing:** show the record state and current recovery explanation; poll rather than rendering a partial report.
- **Failed / cancelled:** show the safe error/status message and available retry action. No report charts or fabricated zero values appear.
- **Completed:** render the validated `fullContent` report. Only this status has a complete persisted report.
- **Not found:** show a plain bordered empty/error panel with Back to dashboard. Do not reveal whether another user owns the ID.

### Completed report order

1. **Profile and analysis summary:** handle, rank/rating when present, analysis window, submissions fetched, and generated date. Nullable profile values render as `—`, not zero.
2. **01 Deterministic metric cards:** submissions, accepted submissions, unique problems solved/attempted, acceptance/solve rates, active days, and contest count. Use the existing stat-grid treatment and tabular numerals.
3. **02 Prioritized AI recommendations:** evidence-linked next steps with title, action, rationale, evidence paths, and priority.
4. **03 Evidence signals:** strengths and growth areas as evidence lists with attempted count, topic/overall rates, and difference; insufficient samples produce no signal.
5. **04 Topic strength map:** per-topic `strong`/`improving`/`weak` cards grouped by state with legend counts, solve rate, attempted/solved problems, recent/earlier acceptance rates, and percentage-point trend. Legacy reports missing `topicStrengthMap` show a run-a-new-analysis empty state; new reports with an empty array show neutral no-data copy.
6. **05 Problems to solve next:** recommended Codeforces problems with title, contest/index meta, rating, tags, reason, and external link (safe Codeforces HTTPS URL, new-tab hint in the accessible name and title). Legacy reports missing `recommendedProblems` show a run-a-new-analysis empty state; new reports with an empty array show neutral no-data copy.
7. **06 Rating progression:** Recharts line chart with rating before/after and signed change, plus its data table.
8. **07 Topic solve rates** and **08 Difficulty solve rates:** flat Recharts bars for solve rates with attempted/solved counts and accessible fallback tables.
9. **09 Detailed tables:** stable topic, difficulty, and language statistics tables.
10. **10 AI interpretations:** five bordered sections in fixed order — performance, topics, difficulty, consistency, recommendations.
11. **11 Provenance & versions:** source counts, analysis window, schema/metric versions, and AI model metadata.

AI text explains deterministic data; it never replaces or restyles missing metrics as invented values. Empty arrays and null ratios are valid completed-report content. Use `states.md` for section-level empty treatment and chart fallbacks.

Completed reports expose Markdown/CSV/PDF export and public share create/copy/revoke controls (`POST/DELETE /analyses/:analysisId/share`); shared reports render the same read-only report content at `/shared/[token]` with theme/language controls. Profile editing, account deletion, and admin/coach PDF export are also implemented.
