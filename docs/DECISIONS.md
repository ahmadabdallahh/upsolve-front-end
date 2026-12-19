# Decisions and bootstrap notes

## Repo hygiene
- `.agents/`, `.hillclimb/`, `.archify/`, `slides/`, `reviews/`, and `design-system/` are local tooling/artifact directories. They are gitignored and can be regenerated or copied from the team workspace. Only app source, config, docs, and tests are tracked by default.
- `tsconfig.json` and `vitest.config.mts` include only app directories, `test/`, root configs, and `e2e/` so vendored tooling never enters typecheck/tests.
- Test fixtures live under `test/fixtures/` outside the production source tree.

## Build configuration
- `API_PROXY_TARGET` is required (no production default) so previews/forks/local setups cannot silently hit production.
- `NEXT_PUBLIC_API_BASE_URL` is validated at startup (`/api/v1` or `http(s)://origin/api/v1`).
- `experimental.agentFeedback` was removed because it rewrote `AGENTS.md` during `next dev`. `cacheComponents` and `partialPrefetching` remain enabled and pages opt out with `instant = false`.
- Tailwind v4 is loaded through `@tailwindcss/turbopack` in `next.config.ts`; `unrs-resolver` is the only Bun `trustedDependencies` entry (sharp is not a direct dependency).
- www-to-apex redirect hosts come from `WWW_HOST`/`APEX_HOST` (production defaults `www.upsolve.xyz` → `upsolve.xyz`).

## Visual rules
- Hard brutalist shadows use a physical top-left offset in both LTR and RTL intentionally.
- Labels use type tokens (`text-label` 12px, `text-label-strong` 13px for form labels/table headers).
- Dark `--line-2` is `#7d7d7d` (>= 3:1 non-text contrast on `--surface`); light inputs remain high contrast.
- Codeforces topic/tag labels and rank names stay English as canonical Codeforces identifiers; rank badges are localized where translated labels exist.

## Compatibility policy
- Unknown `role` enum values degrade to `user` (least privilege) instead of failing the response. Status/version literals remain strict and surface as `INVALID_RESPONSE` with the branded error boundary.
- Delete account requires password re-authentication and type-to-confirm; deactivation keeps data for reactivation.
- Preferences are device/account stored and cleared on logout/session expiry for shared browsers.
- Dependency majors (`@types/node` updated to 22; TypeScript 7 tracked) are handled by Dependabot weekly grouped updates.
