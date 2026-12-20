# Upsolve

Codeforces coaching loop frontend. Upsolve turns public Codeforces submissions and rating history into deterministic metrics, missed-opportunity reviews, a weekly training plan, and evidence-backed AI coaching — in English and Arabic (RTL).

- Production: <https://upsolve.xyz>
- Vercel project: <https://upsolve-front-end.vercel.app>
- Backend API: <https://upsolve-backend.vercel.app>
- Sibling backend repo: `upsolve-backend` (routes, OpenAPI, and backend contracts live there)

## Quick start

Requirements: Bun 1.4.5 and Node >= 22 (pinned in `.nvmrc`). The sibling `upsolve-backend` API is required.

```sh
bun install
cp .env.example .env.local   # defaults to a local backend
bun dev
```

- Frontend: `http://localhost:3001`
- API proxy: `/api/v1/*` rewrites to `API_PROXY_TARGET` (default local `http://localhost:8000`).
- `API_PROXY_TARGET` is required; startup fails if it is missing. Vercel Production sets the production backend explicitly. A Vercel Preview that targets `https://upsolve-backend.vercel.app` fails startup unless `ALLOW_PREVIEW_PROD_API=true` is set explicitly.
- `NEXT_PUBLIC_API_BASE_URL` must be `/api/v1` (proxy mode) or `http(s)://origin/api/v1` (direct mode); startup validates the shape.
- Optional: `NEXT_PUBLIC_SITE_URL` sets the canonical metadata origin and `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` enables cookieless Plausible analytics.
- Production should keep the same-origin proxy with a first-party `SameSite=lax` session cookie, `ALLOW_LOCALHOST_ORIGINS=false`, and HTTPS-only non-localhost `CORS_ORIGINS`.
- Bun-only `trustedDependencies` (`unrs-resolver`) allowlist native install scripts. Tailwind v4 uses the `@tailwindcss/turbopack` loader configured in `next.config.ts`.

## Commands

```sh
bun dev                 # Next.js on port 3001
bun run build           # production build
bun run start           # production server on port 3001
bun run lint
bun run typecheck       # works on a clean clone without .next
bun run test
bun run test:coverage   # coverage with configured threshold
bun run test:e2e        # Playwright smoke suite (frontend webServer; APIs stubbed)
bun run format          # Prettier write
bun run format:check
bun run check:bundle    # static chunk + HTML document budget check after build
```

## Routes

| Route                                                                                        | Purpose                                                                           |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `/`                                                                                          | Public landing page: ICPC/free-tier framing, handle-to-sample entry, auth dialog  |
| `/icpc`                                                                                      | Public ICPC Gym/regional contest list from Codeforces `contest.list?gym=true`     |
| `/demo`                                                                                      | Public sample report, clearly labelled fictional                                  |
| `/about`, `/help`, `/privacy`, `/terms`, `/support`                                          | Product, methodology, legal, and support pages                                    |
| `/login`, `/signup`                                                                          | Dedicated auth pages (Google + forgot password)                                   |
| `/verify-email`                                                                              | Six-digit email verification and resend                                           |
| `/forgot-password`, `/reset-password`                                                        | Password reset flow                                                               |
| `/unsubscribe`                                                                               | Weekly digest unsubscribe using a token in the URL fragment, stripped after load  |
| `/auth/callback`                                                                             | Google OAuth callback (success/linked/two-factor/error)                           |
| `/dashboard`                                                                                 | Handle-first analysis flow, SSE progress, history with filters/undo/multi-select  |
| `/compare`                                                                                   | Compare two completed analyses for the same handle                                |
| `/settings`                                                                                  | Account sections (URL-addressable) and AI providers tab (`?tab=ai`)               |
| `/reports/[analysisId]`                                                                      | Full report with section nav, charts, tables, AI coaching, export, share          |
| `/shared/[token]`                                                                            | Public read-only shared report with signup CTA                                    |
| `/contests`, `/contests/[contestId]`                                                         | Rated contest history/detail, missed opportunities, mobile cards                  |
| `/training`                                                                                  | Weekly training plan with skipped restore, sync, regenerate confirmation          |
| `/admin`, `/admin/analyses/[analysisId]`                                                     | Admin console with URL-backed tabs, step-up reauth for mutations, and report view |
| `/coach`, `/coach/students/[studentId]`, `/coach/students/[studentId]/analyses/[analysisId]` | Coach portal and read-only student reports                                        |

Public SEO/ops endpoints: `/robots.txt`, `/sitemap.xml`, `/security.txt`, `/.well-known/security.txt`, `/manifest.webmanifest`, `/opengraph-image`, `/badge.svg`, and `/shared/[token]/opengraph-image`.

Signup requires email verification before login. An SSE disconnect does not cancel work: the client polls `GET /analyses/:id/status` until completion. Authenticated deep links preserve `?next=` through login/2FA/OAuth. Static pages use the real `/users/me` session query, never cookie presence, so visitors without a session always see Log in / Sign up.

## Product contracts

- **Quota copy**: the free tier is **50 server Gemini AI section requests/day per account** (about 10 full analyses at five sections each), a shared **1,000 section requests/day** ceiling, and **10 new analyses/hour**. Settings shows the remaining section requests; BYOK keys bypass the server quota.
- **ICPC claim**: ICPC framing is backed by the public `/api/v1/contests/icpc` endpoint (Codeforces Gym contests filtered to `type === "ICPC"`) plus the coach portal for teams. No separate ICPC scoreboard/penalty data is ingested.
- **Admin changes**: role, activation, session, and coach-link mutations require a current password or a Google login within the last 15 minutes.
- **Share links**: tokens are encrypted at rest in the backend, expire after 90 days, and public shared pages disable analytics and set `Referrer-Policy: no-referrer`.
- **Weekly digest unsubscribe**: email links use `/unsubscribe#token=...`; the token is sent to the API in `X-Unsubscribe-Token`, not in the page URL or Plausible.

## Runtime, security, and performance

- `proxy.ts` issues a fresh nonce CSP per HTML/page request and sets `x-pathname`; `next.config.ts` owns the other security headers. The matcher no longer excludes arbitrary extensions, so HTML-like paths still get CSP.
- `/badge.svg` and shared-report OG images use `Cross-Origin-Resource-Policy: cross-origin` so they can be embedded from other sites.
- Analytics never queues or sends events on token routes (`/shared`, `/reset-password`, `/auth/callback`, `/unsubscribe`, `/verify-email`).
- Client messages are route-scoped in the initial HTML and the full catalog is loaded lazily after hydration or on language switch. This keeps marketing and app documents small; `check:bundle` also enforces an HTML document budget after build.
- App and landing headers collapse into a labelled mobile menu below desktop widths; static pages include language/theme controls; theme toggle label, `aria-pressed`, and icon share one state.
- The report header resolves rank names from `Report.ranks`, not `Report.header.ranks`; the compare page defaults to second-newest → newest.

## Source of truth

- `docs/FRONTEND.md` — frontend routes, API integration, and verification contract.
- `docs/DECISIONS.md` — architecture/product decisions and bootstrap notes.
- `design-system/design-system.md` — local visual reference (generated/ignored by git; see `docs/DECISIONS.md` for bootstrap).
- Backend contracts/docs/OpenAPI: the sibling `upsolve-backend` repository.

## BYOK AI providers

Settings at `/settings?tab=ai` let a user save encrypted provider keys (Gemini, xAI Grok, DeepSeek, OpenCode Zen, or custom OpenAI-compatible), validate them, choose a default model, and override per analysis. Changing a key or default requires step-up re-authentication. Keys are encrypted at rest in the backend; only the last four characters are shown; reports record the provider and model actually used. Invalid or stale saved preferences fall back to the server default instead of showing one model and running another.
