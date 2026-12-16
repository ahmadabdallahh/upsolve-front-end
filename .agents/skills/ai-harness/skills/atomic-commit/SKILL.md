---
name: atomic-commit
description: Enforce atomic staging, meaningful commit messages, and architectural reasoning.
metadata:
  type: project
---

# Atomic Commit Guide

## Conventional Types
Canonical list: `scripts/lib/commit-types.sh` (`CONVENTIONAL_TYPES`).
This is the single source of truth. `scripts/safe-commit.sh` builds its guard regex from it.
Add or update types there, not here.

## Staging and Commit Workflow
1. Verify only the critical path affected by the active chunk.
2. Stage only files belonging to that chunk (`git add <file>` or `git add -p`); avoid `git add .`.
3. Commit with a clear, meaningful message using `./scripts/safe-commit.sh` or `git commit`.

## Commit Message Template
```text
<type>(<scope>): <concise, meaningful summary of what changed>

Why: Explain the architectural reason, constraint, or bug cause.
Impact: Note affected modules, behavior, or follow-up risks.
