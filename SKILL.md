---
name: ai-harness
description: Multi-agent project OS for frontend work - chunk execution, @grilling self-audit, verification, and atomic Conventional Commits. Load at session start or whenever planning, verifying, reviewing, or committing code.
---

# AI Harness (v3.0 — Grilling Edition)

One workflow for Claude Code, OpenCode, Kimi, Pi, and IDE agents.

## Load order

1. Read `agents/AGENTS.md` — core rules: chunking, @grilling, atomic commits.
2. Read `agents/PROTOCOL.md` — anti-blaster, chunk-by-chunk, critical-only testing.
3. Pick one task skill from `skills/`; read only that file.

## Session start

- Detect stack (Next.js, Vite, Vanilla) from the project's `package.json`.
- Confirm the project's `AGENTS.md` or `CLAUDE.md` exists and matches these rules.
- Output a chunk plan of 3–6 steps before editing anything.

## During work

- Targeted reads only (`rg`, specific line ranges). No wide scans, no large file dumps.
- Non-obvious decisions get a `// Why: ...` comment.
- After each chunk, report: what changed, which check passed, what is next.
- Never guess paths or APIs. Inspect the exact lines or state the gap.
- Strict budget and native-tools rules are enforced verbatim from `agents/AGENTS.md` Section 6: mandatory pre-edit declaration, zero full-repo scans, no re-reads, 200-line cap and modular split, no routine builds or full suites, harness-native tools only. Do not restate or weaken them here.

## @grilling — before calling any feature done

- [ ] Empty, loading, and API error states covered.
- [ ] State survives a hard refresh.
- [ ] Layout holds at 320px, 768px, and 1440px.
- [ ] Logical tab order; descriptive aria-labels.

## Verify and commit

- From the project root, run this skill's `scripts/verify.sh`.
- It checks file-level hygiene (debug residue, secrets, XSS sinks, suppression markers, accessibility basics, insecure URLs), runs lint and typecheck when configured, and runs its self-tests.
- Commit only after verification passes.
- Commit with this skill's `scripts/safe-commit.sh "feat(scope): message" "Why: ..."`.
- One logical change per commit. Conventional types live in `scripts/lib/commit-types.sh`.

## Bundled files

- `agents/` — core rules and execution protocol.
- `scripts/` — bootstrap, verification, commit gate, shared libs.
- `skills/` — atomic-commit, fast-verify, frontend-polish, orchestrator, smart-routing.
- `tests/` — verification self-tests.

## Note on scripts

Scripts resolve their own library files from this skill directory, but run git and write rule symlinks in the caller's current project directory. Invoke them from the project root.
