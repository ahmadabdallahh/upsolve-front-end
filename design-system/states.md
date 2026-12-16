# Data & Feedback States — Upsolve

Use the existing Direction 07 surfaces and tokens for all asynchronous UI. Feedback stays near its source, preserves user input, and never relies on color, a spinner, or a toast alone.

## Shared state contract

| Region | Loading | Empty | Error | Success |
|---|---|---|---|---|
| Login / signup | Disable the submit action; Loader2 + pending label | Not applicable | Field errors stay under inputs; safe API error appears in `.auth-status` | Inline status, then verification or dashboard handoff |
| Verification | Confirm and resend actions have independent pending states | Direct visit allows email entry | Inline invalid/code/network/rate-limit message; retain email and code | Verified message + `/login` action |
| Dashboard initial load | Heading + form/history skeletons | Explain that no analyses exist and point to the handle form | Inline panel with Retry; retain any previously loaded history | Handle form, current analysis, and history visible |
| Inline analysis | Connection state, then `<progress>` and current stage | Before first run, short instruction rather than a blank panel | Safe SSE/API message; preserve handle and last known stage | Completed message + full-report link |
| History page | Three to five fixed-height skeleton rows | **No analyses yet** with guidance above | Keep existing rows; inline pagination error + Retry | Rows and correct Load more/end state |
| Full report | Skeleton metric cards, chart rectangles, and section lines | Empty chart/table says **No data in this analysis** | Route-level retry for fetch failure; not-found has its own message | Complete metrics, Recharts, tables, and five AI sections |

Skeleton blocks use `--elev` and an opacity pulse, with dimensions matching final content. They are `aria-hidden="true"`; one polite loading label describes the region. Avoid gradient shimmer and layout shifts.

Action buttons keep their text visible, use Lucide Loader2, set `aria-busy="true"`, and block duplicate submission. Disable only the affected action: resend must not erase verification input, and Load more must not replace existing rows with a page skeleton.

## Analysis SSE stages

Creation uses `fetch()` to `POST /analyses` with JSON, cookies, CSRF, and `Accept: text/event-stream`; native `EventSource` is not the transport. Parse the body incrementally and ignore heartbeat comments.

`meta` arrives first and supplies `analysisId` with `processing`. `progress` values are non-decreasing pipeline boundaries, not time estimates. Do not add fake timer-based increments.

| Event / stage | UI label | Value |
|---|---|---:|
| `meta` | Analysis started | 0% before first progress |
| `fetching_codeforces` | Fetching Codeforces activity | 5% |
| `normalizing` | Normalizing submissions | 15% |
| `calculating_metrics` | Calculating metrics | 25% |
| AI started / completed — performance | Interpreting performance / Performance ready | 30% / 35% |
| AI started / completed — topics | Interpreting topics / Topics ready | 40% / 45% |
| AI started / completed — difficulty | Interpreting difficulty / Difficulty ready | 50% / 55% |
| AI started / completed — consistency | Interpreting consistency / Consistency ready | 60% / 65% |
| AI started / completed — recommendations | Preparing recommendations / Recommendations ready | 70% / 75% |
| `validating_report` | Validating full report | 92% |
| `persisting` | Saving report | 97% |
| `complete` | Report ready | 100% in UI |

AI stages use the `section` field to select the label. A `section` event can reveal its validated preview in the same fixed report order. These previews are interim only; do not label them a saved partial report.

`complete` is terminal and arrives only after persistence. Link its `analysisId` to `/reports/[analysisId]`. Terminal `error` and `complete` are mutually exclusive. Show the safe error message, failed stage/section when supplied, and Retry only when `retryable: true`; never automatically create another analysis.

Use one `<progress max="100" aria-label="Analysis progress">` and one `role="status" aria-live="polite" aria-atomic="true"` message for stage changes. The bar has a visible text percentage. Section previews should not each assert a live announcement.

## Disconnect → continue polling

A closed browser stream stops delivery only. It does **not** cancel backend work and must not create a duplicate analysis.

1. Store `meta.analysisId` and retain the last displayed stage. If the stream ends before `complete` or `error`, show **Disconnected. Analysis continues.** in an inline `role="alert"` using `--warn`.
2. Stop the local reader, but do not call the cancel endpoint. Keep the dashboard form and existing history usable.
3. Poll `GET /analyses/:analysisId` with credentials while status is `pending` or `processing`. This MVP endpoint returns terminal state and `fullContent`; `/status` is the lightweight alternative.
4. Start polling at roughly 3 seconds, back off after failures to a 15-second maximum, and respect `Retry-After` on `429`. Stay within the analysis-read rate limit. `401` returns to login; `404` shows the owned-report not-found state.
5. Stop on `completed`, `failed`, or `cancelled`. Completed shows the report link; failed shows its safe error and retry affordance; cancelled shows its terminal label. Never leave a permanent spinner after a terminal response.

Explicit **Cancel analysis** is a separate user action using `POST /analyses/:analysisId/cancel`. Closing a tab, unmounting React, or aborting fetch is not cancellation. Do not silently restart SSE as a new POST without the same idempotency key.

## History statuses and pagination

| Backend status | Presentation | Available content/action |
|---|---|---|
| `pending` | Mono bordered **Pending**, `--muted` + clock icon | Owned record; continue status recovery |
| `processing` | **Processing**, `--accent` + activity/clock icon | Current stage if known; continue polling |
| `completed` | **Completed**, `--ok` + check icon | Open full report |
| `failed` | **Failed**, `--danger` + warning icon | Safe error; Retry when permitted |
| `cancelled` | **Cancelled**, `--muted` + X icon | Retry action; no partial report |
| Stream disconnected (UI only) | **Disconnected**, `--warn` + warning icon | Continue polling; do not change backend status |

Load `GET /analyses?limit=20`, newest first. When `nextCursor` is present, show **Load more** and request `GET /analyses?limit=20&cursor=<nextCursor>`.

- Keep prior rows in place and append new records, deduplicating by analysis ID.
- Show Loader2 + **Loading…** only in the Load more button. On error, restore **Load more** or expose **Retry load more** without discarding the cursor.
- When `nextCursor` is null, remove the button and show a subtle **End of history** label if context needs it. No numbered page controls are required.
- A refresh replaces the cursor sequence only after success. A background-refresh error leaves the current list usable.

## Tables, Recharts, and reduced motion

- Use semantic tables for history and every chart's equivalent data. Keep column headers visible and numeric values tabular. Narrow-screen wrappers are labeled `tabindex="0"` scroll regions.
- Recharts uses `accessibilityLayer`, a visible heading, short summary, and matching table. Empty series show the empty state rather than an unexplained blank SVG.
- Chart loading uses a fixed-height rectangle so axes and tables do not jump. Chart failure leaves the table available.
- Use `--accent` for primary series, `--text` for comparison, `--line` for grids, and `--text2` for labels. Status icons and text duplicate color meaning.
- Under `prefers-reduced-motion: reduce`, stop CSS pulses/spinner rotation and pass `isAnimationActive={false}` to Recharts. The static loader, progress value, and status text remain visible.
