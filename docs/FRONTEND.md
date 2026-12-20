# Upsolve frontend

This document defines the Next.js frontend's pages, topology, and frontend-only contracts. Backend contracts, OpenAPI, and security docs live in the sibling `upsolve-backend` repository.

## Topology and local development

| Process | Local origin | Responsibility |
| --- | --- | --- |
| Next.js | `http://localhost:3001` | Pages, auth flows, SSE consumption, report rendering, `/api/v1/*` rewrite proxy |
| Express | `http://localhost:8000` | `/api/v1` API, sessions, CSRF, analysis, persistence |

The browser calls the same-origin Next.js path `/api/v1/*`; Next rewrites it to `API_PROXY_TARGET`. `API_PROXY_TARGET` has no production default and must be set explicitly. `NEXT_PUBLIC_API_BASE_URL` defaults to `/api/v1` and is validated at startup.

```dotenv
# upsolve-front-end
NEXT_PUBLIC_API_BASE_URL=/api/v1
API_PROXY_TARGET=http://localhost:8000
```

Production sets `API_PROXY_TARGET=https://upsolve-backend.vercel.app` only in the Production Vercel environment. Preview deployments pointing at the production backend fail startup unless `ALLOW_PREVIEW_PROD_API=true` is set explicitly. All requests use `credentials: "include"`; the backend `HttpOnly` session cookie is first-party through the proxy.

Production security posture: keep the same-origin proxy topology so the session cookie stays first-party with `SameSite=lax` (do not set `SameSite=None` unless the frontend and API are genuinely cross-site). Keep `ALLOW_LOCALHOST_ORIGINS=false` and exclude localhost from `CORS_ORIGINS` in production; production CORS origins must be HTTPS. Analytics is skipped on token-bearing routes (`/shared/*`, `/reset-password`, `/auth/callback`, `/unsubscribe`, `/verify-email`), and those routes send `Referrer-Policy: no-referrer`.

## Page map

| Route | Access | Summary |
| --- | --- | --- |
| `/` | Public | Landing page, sample-report handle entry, auth dialog, footer legal links |
| `/demo` | Public | Sample report with signup CTA |
| `/about`, `/help`, `/privacy`, `/terms`, `/support` | Public | About, methodology/help, privacy, terms, support |
| `/login`, `/signup` | Public | Forms shared with auth dialog; login shows verification/session-expiry notices and prefills email; `?next=` same-origin return path |
| `/verify-email` | Flow | OTP verification and resend; success redirects to login prefilled with verification notice |
| `/forgot-password`, `/reset-password` | Public | Password reset flow |
| `/auth/callback` | Public | OAuth callback; waits for session confirmation before enabling Continue |
| `/dashboard` | Auth | Handle-first analysis form with Advanced options, onboarding card, SSE progress, history (filters, compare entry, undo delete, bulk select) |
| `/compare` | Auth | Two completed analyses, grouped by handle, deep links resolve exact IDs, load older analyses |
| `/settings` | Auth | URL-addressable sections (`?section=`), AI tab (`?tab=ai`), profile/preferences/security/sessions/data incl. permanent delete |
| `/reports/[analysisId]` | Auth | Report with verdict, sticky TOC, charts (lazy-loaded, downsampled), paginated tables, export, explicit share creation |
| `/shared/[token]` | Public | Read-only shared report, OG image, signup/analyze CTAs |
| `/contests`, `/contests/[contestId]` | Auth | Mobile cards/desktop table with sorting and labeled cells; contest detail tables |
| `/training` | Auth | Weekly plan, skipped restore section, regenerate confirmation, sync, history |
| `/admin`, `/admin/analyses/[analysisId]` | Admin | URL-backed tabs, confirmed destructive actions, read-only report |
| `/coach/...` | Coach | Assigned students, analyses, contest history, read-only reports |

## Contracts and quality gates

- Zod schemas in `lib/api/contracts.ts` are the response validation source; strict errors surface as `INVALID_RESPONSE`.
- `apiFetch` applies a 15s timeout by default, supports per-call `timeoutMs`, propagates caller `AbortSignal`, and validates 204 only for void schemas. Long-running training generation uses 150s, contest loads 150s, and exports 120s.
- Global 401 handling clears cached account data, preserves `next`, and syncs logout across tabs.
- A failed analysis stream at `recommendations` (`{items}` without `summary`) is covered by SSE regression tests; invalid SSE frames are skipped.
- Quality gates run in `.github/workflows/ci.yml`: lint, typecheck, format check, unit tests, coverage, build, bundle budget, audit; Playwright smoke suite in a second job.
