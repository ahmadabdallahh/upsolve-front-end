# Upsolve

Codeforces coaching loop frontend. Upsolve turns public Codeforces submissions and rating history into deterministic metrics, missed-opportunity reviews, a weekly training plan, and evidence-backed AI coaching — in English and Arabic (RTL).

- Frontend: <https://upsolve-front-end.vercel.app>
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
- `API_PROXY_TARGET` is required; startup fails if it is missing. Production sets the production backend explicitly in Vercel Production only. A Vercel Preview deployment that targets `https://upsolve-backend.vercel.app` fails startup unless `ALLOW_PREVIEW_PROD_API=true` is set explicitly.
- `NEXT_PUBLIC_API_BASE_URL` must be `/api/v1` (proxy mode) or `http(s)://origin/api/v1` (direct mode); startup validates the shape.
- Production should keep the same-origin proxy with a first-party `SameSite=lax` session cookie, `ALLOW_LOCALHOST_ORIGINS=false`, and HTTPS-only non-localhost `CORS_ORIGINS`.
- Bun-only `trustedDependencies` (`unrs-resolver`) allowlist native install scripts. Tailwind v4 uses the `@tailwindcss/turbopack` loader configured in `next.config.ts`.

## Commands

```sh
bun dev                 # Next.js on port 3001
bun run build           # production build
bun start               # production server
bun run lint
bun run typecheck       # works on a clean clone without .next
bun run test
bun run test:coverage   # coverage with configured threshold
bun run test:e2e        # Playwright smoke suite
bun run format          # Prettier write
bun run format:check
bun run check:bundle    # static bundle budget check after build
```

## Routes

| Route                                                                                        | Purpose                                                                          |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `/`                                                                                          | Public landing page, handle-to-sample entry, and auth dialog                     |
| `/demo`                                                                                      | Public sample report                                                             |
| `/about`, `/help`, `/privacy`, `/terms`, `/support`                                          | Product, methodology, legal, and support pages                                   |
| `/login`, `/signup`                                                                          | Dedicated auth pages (Google + forgot password)                                  |
| `/verify-email`                                                                              | Six-digit email verification and resend                                          |
| `/forgot-password`, `/reset-password`                                                        | Password reset flow                                                              |
| `/auth/callback`                                                                             | Google OAuth callback (success/linked/two-factor/error)                          |
| `/dashboard`                                                                                 | Handle-first analysis flow, SSE progress, history with filters/undo/multi-select |
| `/compare`                                                                                   | Compare two completed analyses for the same handle                               |
| `/settings`                                                                                  | Account sections (URL-addressable) and AI providers tab (`?tab=ai`)              |
| `/reports/[analysisId]`                                                                      | Full report with section nav, charts, tables, AI coaching, export, share         |
| `/shared/[token]`                                                                            | Public read-only shared report with signup CTA                                   |
| `/contests`, `/contests/[contestId]`                                                         | Rated contest history/detail, missed opportunities, mobile cards                 |
| `/training`                                                                                  | Weekly training plan with skipped restore, sync, regenerate confirmation         |
| `/admin`, `/admin/analyses/[analysisId]`                                                     | Admin console with URL-backed tabs and report view                               |
| `/coach`, `/coach/students/[studentId]`, `/coach/students/[studentId]/analyses/[analysisId]` | Coach portal and read-only student reports                                       |

Signup requires email verification before login. An SSE disconnect does not cancel work: the client polls `GET /analyses/:id/status` until completion. Authenticated deep links preserve `?next=` through login/2FA/OAuth.

## Source of truth

- `docs/FRONTEND.md` — frontend routes, API integration, and verification contract.
- `docs/DECISIONS.md` — architecture/product decisions and bootstrap notes.
- `design-system/design-system.md` — visual system (checked in for local reference; see `docs/DECISIONS.md` for bootstrap).
- Backend contracts/docs/OpenAPI: the sibling `upsolve-backend` repository.

## BYOK AI providers

Settings at `/settings?tab=ai` let a user save encrypted provider keys (Gemini, xAI Grok, DeepSeek, OpenCode Zen, or custom OpenAI-compatible), validate them, choose a default model, and override per analysis. Keys are encrypted at rest in the backend; only the last four characters are shown; reports record the provider and model used.
