# Analytics and success metrics

Product analytics are intentionally lightweight: events are appended to `localStorage`
(`upsolve:analytics`, last 200 events) and pushed to `window.dataLayer` when a tag manager is
present. When `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` is configured, `app/layout.tsx` also loads
Plausible (cookieless page views). See `/privacy` for the user-facing disclosure.

## Event vocabulary (`lib/analytics.ts`)

| Event | When it fires |
| --- | --- |
| `landing_view` | Landing page view |
| `signup_started` / `signup_submitted` | Signup form submit / successful request |
| `email_verified` | Email verification succeeds |
| `analysis_started` / `first_analysis_started` | Analysis run starts (first run flagged separately) |
| `analysis_completed` | Analysis stream completes |
| `plan_created` | A training plan is created: regeneration or one-click next week succeeds (not on plan view) |
| `training_item_completed` | A plan item is marked done |
| `plan_completed` | All items in an active plan are done (once per plan id in a session) |
| `week2_return` | User returns at least 7 days after the previous visit |
| `report_useful` / `training_item_feedback` | Report usefulness and per-item feedback |

## Success metrics

Do not evaluate only report views (`analysis_completed`). Track the full upsolve loop:

1. **Loop activation**: `first_analysis_started` → `analysis_completed` → `plan_created`.
2. **Loop completion**: `training_item_completed` → `plan_completed` per plan.
3. **Weekly retention**: `week2_return` and `plan_created` with `source: "next_week"`.
4. **Loop quality**: `report_useful` and `training_item_feedback` responses.
