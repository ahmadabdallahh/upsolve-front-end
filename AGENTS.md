<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Upsolve project workflow

- Read `design-system/design-system.md` before UI work (legacy prototype filename `direction-07.html`). Keep the design-system files in sync when visual rules change.
- Read `docs/FRONTEND.md` before route, auth, API, SSE, or testing changes. Keep shared Zod schemas as the validation source.
- Use `frontend-ui-engineering` and `vercel-react-best-practices` for components/data hooks. Keep data hooks separate from presentational UI and handle loading, error, empty, and pending states.
- Use `code-review`, `test-guard`, and `web-design-guidelines` before shipping UI changes. Use `design-hillclimb` only when independent visual scoring is requested.
- Use `agent-browser` or `playwright-cli` for browser smoke checks. Use `handoff` for agent-to-agent handoff.
- Delegate independent file lanes to subagents; do not let lanes edit shared files concurrently. Run `bun run typecheck`, `bun run test`, and `bun run lint` before completion.
- Do NOT run `bun run build` after routine or small changes. Run it only when explicitly requested, on release, or when the build itself is the change under test.
