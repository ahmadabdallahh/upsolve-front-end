# AI Harness: Multi-Agent Project OS (v3.0 - Grilling Edition)

Global skill package. Rules, scripts, and task modules for Claude Code, OpenCode, Kimi, Pi, and IDE agents.

## Cross-Agent Compatibility
- `agents/AGENTS.md` is the single source of rules. Its Section 6 is the canonical strict-budget and native-tools rule. `agents/PROTOCOL.md` and `SKILL.md` reference it instead of restating it.
- `scripts/bootstrap.sh` creates `CLAUDE.md`, `.rules`, `.PROTOCOL.md`, and `.claude.md` links in the target project. It never overwrites regular files.
- At session start, read the rules file in the project root and confirm the active agent references it.
- Detect the stack from the target project's `package.json` (Next.js, Vite, or Vanilla).
- Run every script from the target project root. Scripts resolve their libraries inside this skill directory.

## Strict Execution Rules
Canonical rule: `agents/AGENTS.md`, Section 6. Apply on every turn.
- Before any edit, state in 2-3 short lines: the exact files and lines to inspect, and the plan.
- Zero full-repo discovery. No whole-repo listing, large file dumps, or unrelated directory scans. Start at the entry point or target file. Use narrow searches with explicit paths and small line ranges.
- If a file exceeds about 150-200 lines, read only the slice around the target symbol. Never re-read an unchanged file.
- 200-line cap: any code file created or modified in the current chunk that ends over 200 lines must be split into smaller, cohesive modules before the chunk is complete. Check only files touched in the current chunk.
- Modularity: split by clear responsibility. Do not dump unrelated helpers, types, or constants into an existing file to dodge the cap. Keep imports and exports clean; remove dead code and stale references after a split. Re-run the critical-path check after splitting.
- State the exact missing file or path when unsure. Never guess or scan blindly.
- Keep tool calls and explanations minimal, targeted, and non-repetitive.
- Write clean, complete code for the exact stack. No placeholders or unverified assumptions.
- Check security and reliability before finishing: injection or XSS, unsafe dynamic execution, hardcoded secrets or tokens, unhandled promises or errors, and broken edge cases.
- Do not add bloated test suites unless asked. Verify only the critical path affected by the change.
- Do not run a build or a full project test suite by default. Run a build only when the change is critical or the build itself is being verified. Check only the most relevant feature and the changed critical path.
- Native tools only. Use the harness file tools: `Read`, `Edit`, `Write`, `Glob`, `Grep`, `Bash`, `Agent`. Never use Python, Node, or other interpreters and scripts, shell heredocs, redirects, `sed`, `awk`, or `perl` to read, write, or modify files. `Bash` is for non-edit commands only: `git`, `rg`, builds, and tests.

## Getting Started
1. From the target project root, run `<this-skill>/scripts/bootstrap.sh`.
2. Detect the stack and output a chunk plan of 3-6 small steps. Verify after each chunk.
3. Verify: `<this-skill>/scripts/verify.sh`
4. After verification passes, commit: `<this-skill>/scripts/safe-commit.sh "feat(ui): add item" "Why: explain architecture"`

## System Map
- `agents/`: core rules (`AGENTS.md`, `PROTOCOL.md`).
- `scripts/`:
  - `bootstrap.sh`: creates rule links in the project; never overwrites regular files.
  - `verify.sh`: calls the file-level gate for every changed file, then runs configured lint, typecheck, and self-tests.
  - `safe-commit.sh`: conventional-commit gate; runs verification first.
  - `commit-helper.sh`: backward-compatible alias for `safe-commit.sh`.
  - `lib/verify-lib.sh`: file-level checks shared with the self-tests.
  - `lib/commit-types.sh`: canonical Conventional Commit types; supports scope and the breaking `!` marker.
- `tests/verify-lib_test.sh`: self-tests for every verification helper.
- `skills/`: atomic-commit, fast-verify, frontend-polish, orchestrator, and smart-routing task helpers.

## Verification Checks
`scripts/verify.sh` calls `verify_changed_file` for each changed file that exists. It then runs lint and typecheck when configured, followed by the self-tests.

File-level checks:
- Secrets: hardcoded keys, tokens, passwords, or private keys with long quoted values. Case-insensitive.
- Frontend security: `dangerouslySetInnerHTML`, `innerHTML =`, `document.write(`, `eval(`, and `new Function(`.
- Debug residue: `console.log(` and `debugger`, except in test files.
- Suppression markers: `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, and `eslint-disable`.
- Accessibility: `<img>` elements without `alt`, and `target="_blank"` links without `rel`.
- Insecure URLs: `http://` in `src` or `href` attributes.

Test files and test fixtures are skipped by the aggregate gate. Each check function stays directly testable.

Limits: these are grep and bash heuristics, not AST parsing. Multi-line JSX can produce false positives. Keep real lint and typecheck configured in the target project.

## Frontend Standards
- Why: every non-obvious decision needs a `// Why: ...` comment.
- A11y: accessible-first development with logical tab order and descriptive labels.
- State: theme, auth, and form state must survive a hard refresh or tab switch.
- Hydration: client components must not cause SSR mismatches.

## @grilling Self-Audit
Before declaring any feature complete:
- [ ] Edge cases: empty, loading, API errors.
- [ ] State survives a hard refresh.
- [ ] Layout holds at 320px, 768px, and 1440px.
- [ ] Logical tab order; descriptive aria-labels.
