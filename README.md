# Upsolve

Codeforces AI Performance Analyzer frontend. Upsolve turns a public Codeforces profile, submissions, and rating history into deterministic metrics, charts, and prioritized coaching.

## Demo

- Frontend: <https://upsolve-front-end.vercel.app>
- Backend API: <https://upsolve-backend.vercel.app>
- Both Vercel projects are linked to their GitHub repositories (`main` auto-deploys).

## Quick start

Requirements: Bun and the sibling `custom-code-force-backend` Express/PostgreSQL API.

```sh
bun install
cp .env.example .env.local
bun dev
```

- Frontend: `http://localhost:3001`
- API default: `http://localhost:8000/api/v1`
- Set the backend `FRONTEND_URL=http://localhost:3001` so CORS, credentials, and CSRF origins match.
- The browser calls Express directly with the session cookie and CSRF token. No Next.js proxy is used.
- Production cross-site deployments require backend cookie settings compatible with credentialed requests (`SameSite=None; Secure` when hosts differ).

## Commands

```sh
bun dev          # Next.js on port 3001
bun run build    # release / requested checks only
bun start        # production server on port 3001
bun run lint
bun run typecheck
bun run test     # focused Vitest suite
```

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Public Direction 07 landing page and auth dialog |
| `/login`, `/signup` | Dedicated auth pages using shared forms (Google + forgot password) |
| `/verify-email` | Six-digit email verification and resend |
| `/forgot-password` | Request password-reset token |
| `/reset-password` | Consume reset token and set a new password |
| `/auth/callback` | Google OAuth callback (success/linked/two-factor/error) |
| `/dashboard` | Codeforces handle form, AI provider/model per-run picker, live analysis progress, cursor history with status/handle filters and inline remove |
| `/settings` | Account tab (profile, preferences, security including 2FA, sessions, data) and AI providers tab (encrypted BYOK keys, default model) |
| `/reports/[analysisId]` | Complete report, Recharts visualizations, topic strength map, recommended problems, AI coaching, Markdown/CSV/PDF export, public sharing |
| `/shared/[token]` | Public read-only shared report |
| `/admin` | User search/detail, role changes, deactivate/reactivate, session revocation, coach-student links, read-only analyses, audit events |
| `/admin/analyses/[analysisId]` | Read-only full report with Markdown/CSV/PDF export |
| `/coach` | Assigned active eligible students with cursor pagination |
| `/coach/students/[studentId]` | Student profile (email hidden), analysis history, contest history linked to shared analysis |
| `/coach/students/[studentId]/analyses/[analysisId]` | Read-only student report with Markdown/CSV/PDF export |
| `/contests` | Rated contest history for saved profile handle or `?handle=` override, with rating changes, solve/upsolve/missed counts, window confidence, and cursor pagination |
| `/contests/[contestId]` | Authenticated | Full deterministic contest analysis: summary metrics, missed opportunities, problem breakdown with verdicts/timing/solve duration, and `windowSource` confidence |
| `/training` | Weekly training plan with handle, progress, streak, recommended problem cards (**Done**/**Skip**), regenerate control, archived histories, and loading/error/empty/all-skipped states |

Signup requires email verification before login. The backend owns sessions and CSRF. An SSE disconnect does not cancel work: the client keeps the analysis ID and polls it until completion or failure.

## Architecture

Interactive diagram: [Upsolve system architecture](.archify/architecture-upsolve-overview-20261217-171540/upsolve-architecture.html).

Key pieces: Next.js App Router shell with `RequireAuth`, TanStack Query hooks, a credentialed CSRF/Zod API client, SSE streaming with disconnect polling, Express API, PostgreSQL, BYOK AI providers with server Gemini fallback, and Vercel hosting with GitHub auto-deploy.

## Source of truth

- `design-system/design-system.md` and `design-system/direction-07.html` — canonical Editorial Brutalist visual system.
- `docs/FRONTEND.md` — frontend routes, API integration, and verification contract.
- `docs/` — backend API, SSE, report data, and security contracts.
- `AGENTS.md` — project instructions and subagent routing.
- `.agents/skills/` + `skills-lock.json` — committed project-local agent skills.

## Current MVP scope

Included: email/password signup, verification, login, logout, session guards, email-OTP two-factor authentication, password reset, Google OAuth login/callback, analysis creation with inline SSE progress, manual retry and disconnect polling, cursor history with status/handle filters, inline analysis deletion, full report with charts and Markdown/CSV/PDF export, public report sharing (`/shared/[token]`), Codeforces-rated contest performance list/detail with missed opportunities, weekly training plan (`/training`) with dashboard next-action card, account settings (profile, preferences, sessions, security, export, deactivate/reactivate), RBAC admin/coach portals with student coach visibility, BYOK AI providers with per-run override, English/Arabic with RTL, and light/dark themes.

## BYOK AI providers

Settings at `/settings` let a user save encrypted provider keys (Gemini, xAI Grok, DeepSeek, OpenCode Zen, or a custom OpenAI-compatible endpoint), validate them, choose a default model, and override provider/model per analysis. The backend stores keys encrypted at rest and returns only masked tails; reports record the actual provider/model used.
