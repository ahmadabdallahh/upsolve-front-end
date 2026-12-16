# Hillclimb config — CP Intelligence

Saved: 2026-12-14
Mode: one-shot council review (climb deferred by user choice)

## Council

- codex (gpt-6-luna, effort=high)
- pi (auto)
- opencode (freellmapi/auto)

Excluded: kimi (no read-only mode), user's own model.

## Criteria (keys)

- non_ai_look
- brutalist_fidelity
- readability_hierarchy
- craft_consistency

Success bar: every criterion >= 7, no high-severity findings. Each judge also gives overall 0-10.

## Coverage

- Screen: direction-07.html (editorial brutalist, copy verbatim from kinetic.html)
- States: dark+light x 1440+390 full page; login open dark@1440; signup open light@390
- Evidence: .hillclimb/captures/ + .hillclimb/manifest.json

## Rounds

- review (council v1, `.hillclimb/d07/council`): pi 8/10 (2 findings: 1 medium, 1 low, 0 high),
  opencode 10/10 (0 findings), complex (codex high) failed 3x — no verdict.
- review (council v2, `.hillclimb/d07/council-v2`, feature lane swapped in for complex):
  opencode 9/10 (2 low findings), feature (codex medium) failed 2x, review-debate failed 1x — no verdict.
- Result: 2 complete independent verdicts on identical evidence + brief. Codex lanes unavailable.
  Success bar met: min criterion 7, zero high-severity findings.
- Behavior pass: 11/11 (theme, auth open/tabs/escape/validation/signup/logout, mobile menu, no h-overflow 390).
