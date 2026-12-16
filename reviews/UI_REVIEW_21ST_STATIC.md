# 21st static review — output summary

Command: `npx -y @21st-dev/cli@latest review . --json`
Raw JSON was captured outside the repo. No files were auto-fixed.

## Summary

| Metric | Count |
|---|---|
| Files reviewed | 85 |
| Errors | 1 |
| Warnings | 59 |
| Suggestions | 221 |

The single error is `focus-outline-none` at `components/ui/text-field.tsx:34`. It is a false positive: the input has `focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]` on the same element and the global `:focus-visible` outline rule is intact. Recorded as FYI in `reviews/UI_REVIEW_FINDINGS.md`.

## Rule distribution in application code

196 findings came from app files; the rest came from `design-system/direction-07.html` and `kinetic.html`, which are prototypes and not the app surface.

| Rule | Count | Assessment |
|---|---|---|
| `copy-no-all-caps` | 98 | Mostly deliberate Direction 07 style; noise without a project exemption. |
| `typography-arbitrary-size` | 56 | Deliberate editorial scale; a few values could move to tokens. |
| `design-hardcoded-color` | 33 | Largely CSS token definitions; ignore there, check literal color use in components. |
| `focus-outline-none` | 1 | False positive, see above. |
| `typography-inline-family` | 4 | Real drift: chart tick styles in `rating-chart.tsx:66,76` and `rate-bar-chart.tsx:75,83` inline `var(--font-geist-mono)` instead of using the configured token. |
| `responsive-min-width` | 4 | Real risk: `rating-chart.tsx:102` and `report-tables.tsx:55,87,121` use `min-w-[640px]`. Containers scroll horizontally, but only if the wrapper has `overflow-x-auto`; verify each wrapper. |

## Notes

- `21st-ui-review` expects `.21st/design.json`; this repo has no such file. The tool ran on built-in rules. The project source of truth remains `design-system/direction-07.html` and `design-system/design-system.md`.
- Warnings about inline font families in `direction-07.html` and `kinetic.html` were excluded from the app findings because those files are design references, not shipped UI.
- No deterministic fix was applied. The chart font drift and min-width items are listed as Optional/Nit in `reviews/UI_REVIEW_FINDINGS.md` so a human can decide whether the scroll wrappers are sufficient.
