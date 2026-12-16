---
name: frontend-polish
description: Targeted UI audit for spacing, visual balance, layout stability, and accessibility.
metadata:
  type: project
---

# Frontend Polish & Craft

Use this skill for tasks involving UI changes or visual polishing on affected components.

## Core Heuristics

1. **Spacing:**
   - Keep `gap`, `p-*`, and `m-*` consistent with the project's design tokens. Avoid magic numbers.
   - Maintain consistent vertical spacing between sections and blocks.
2. **Typography & Hierarchy:**
   - Keep font sizes aligned to a consistent scale (such as 14, 16, 20, 24, 32).
   - Ensure clear visual hierarchy and contrast between headings, subheadings, and body text.
3. **Accessibility (A11y):**
   - Provide visible `:focus-visible` indicators on interactive elements.
   - Add descriptive `aria-label` attributes to icon-only controls.
   - Maintain WCAG AA contrast across text and UI surfaces.
4. **Visual Polish:**
   - Keep border-radius values consistent across matching component types (such as buttons and cards).
   - Verify optical alignment of icons next to labels and check dark/light theme balance.
5. **Layout Stability:**
   - Use `aspect-ratio` or skeleton placeholders to avoid layout shifts during loading.

**Action:** Before proposing UI code, run a focused visual audit on the affected UI elements and note only real spacing, alignment, or accessibility fixes needed for the current change.
