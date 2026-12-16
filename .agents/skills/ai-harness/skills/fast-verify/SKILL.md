---
name: fast-verify
description: Smart, lightweight verification of staged changes.
metadata:
  type: project
---

# Fast Verification

Ensure zero regressions without heavy test bloat.

## Targeted Strategy
1. **Identify Staged:** `git diff --cached --name-only`.
2. **Lint Staged:** Only run linter/prettier on those specific files.
3. **Type Safety:** Run `tsc --noEmit` but filter output for staged files.
4. **Smoke Check:** 
   - Check for "Console Logs" or "TODOs" left in code.
   - Verify non-obvious comments explain the "Why".
5. **No Heavy Suites:** Do not run Playwright, Cypress, or full Vitest suites unless the core logic of a critical service changed.

**Usage:** Always run `./scripts/verify.sh` before declaring a task "done".
