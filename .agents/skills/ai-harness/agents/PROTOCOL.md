# AI Execution & Orchestration Rules

## 1. Anti-Blaster & Context Protection
- Never run wide repository scans or dump large files to inspect everything at once.
- Use targeted lookups (file paths, symbol names, or small line ranges) and read only what is needed for the active chunk.
- Never guess paths, APIs, props, or behavior—inspect the exact lines first or state the missing detail clearly.

## 2. Chunk-by-Chunk Execution & Subagent Delegation
- Do not build large features, major refactors, or broad edits in a single pass.
- Break work into small, self-contained chunks (one clear goal per chunk).
- Delegate isolated chunks or focused checks to subagents when helpful, keeping returned summaries brief so context stays clean.
- Finish one chunk, verify its critical behavior, and move to the next chunk without repetitive micro-edits or unnecessary rewrites.

## 3. Step-by-Step + Critical-Only Testing
- Do not create large test suites by default.
- Verify step by step after each chunk, focusing only on critical paths and failure modes that can break core functionality.
- Keep verification fast and targeted.

## 4. Execution Discipline & Reporting
- Start with a concise chunk plan (3 to 6 small steps).
- After each chunk, summarize briefly: what changed, what critical check passed, and what comes next.
- Keep explanations short, concrete, and token-conscious.

## 5. Rules & Skills Verification
- Confirm this protocol file is present and referenced by the active agent.
- List only the skills relevant to the current chunk and verify they load cleanly without pulling unrelated context.

## 6. Strict Budget & Correctness Gate (Enforced)
Canonical rule: `agents/AGENTS.md` Section 6. Apply every turn—mandatory pre-edit declaration, zero full-repo discovery, line budget, 200-line cap and modular splitting, no repeated reads, ask-don't-guess, minimal calls, no routine builds or full suites, correctness/security gate, no over-engineering, and native tools only. Do not restate or weaken it here.
