# CP Intelligence homepage (direction 07) design review: independent judge brief

You are one judge on a design council. Score the homepage of direction 07 for CP Intelligence from the evidence in this directory. Other judges score the same evidence independently; you will never see their scores and they will never see yours. Judge only what the evidence shows.

This is a review, not an implementation task. Do not create, edit, or delete any file. Do not run builds or tests. Read files only.

## Product

CP Intelligence is a competitive programming training platform: athletes connect their profile, then track problems solved, rating, topic proficiency and weekly goals. This screen is the marketing homepage — its job is to make a visitor trust the product and start the sign-up flow. The user's own brief: they wanted a design system that does **not** look AI-generated ("I want to show it like not AI generated design").

## Evidence

- `manifest.json` lists every image with its state, theme, viewport and what it shows. Read it first.
- Six screenshots: desktop (1440) and mobile (390) full pages in dark and light themes, plus the auth dialog (log in dark 1440, sign up light 390). Open every image.

## Rubric

Use whole numbers from 0 to 10 for each criterion and overall. Apply these anchors.

- **10**: you cannot name a concrete defect for this criterion that the evidence shows.
- **8–9**: only minor polish defects.
- **5–7**: noticeable defects a careful person would hit in normal use.
- **2–4**: defects that defeat the criterion's purpose in common cases.
- **0–1**: the criterion fails broadly.

Any score below 10 must be justified by at least one finding.

1. **non_ai_look.** No glassmorphism, glow blobs, pill-shaped nav/buttons, or cyan-on-blue gradients; the screen should read as hand-designed by a person with taste, not generated. High score: flat surfaces, one accent color, deliberate imperfection, nothing from the generic AI landing-page vocabulary.
2. **brutalist_fidelity.** The editorial-brutalist direction is actually executed: hard 1px borders, no border-radius, type-led hierarchy (huge uppercase grotesque headlines, mono labels), visible grid, asymmetric layout (offset cards, split hero). High score: the direction is consistent in every section, not just the hero.
3. **readability_hierarchy.** Headline / label / body levels are scannable at 1440 and 390 in both themes; contrast holds; no text clipped or overlapping. High score: clear entry point, legible small mono labels, both themes equally readable.
4. **craft_consistency.** Spacing rhythm, alignment, borders and component shapes consistent across sections; states coherent (auth dialog, buttons, theme toggle); nothing broken, half-visible or misaligned. High score: a careful reviewer finds no seams between sections or states.

Then give an **overall** score from 0 to 10 for the screen as a whole, as the person using it would experience it, and a one-sentence **verdict** in plain words.

## Settled decisions

These are deliberate. Do not deduct for them and do not propose reversing them. If the evidence shows one implemented incorrectly, that is a defect.

- Copy is verbatim from the previous design (headlines, section text, footer) — wording is fixed, do not critique it.
- One accent color (orange-red) on near-black / paper-white; dark default with light toggle — palette is fixed.
- Full-bleed rectangular nav bar (not a floating pill), zero border-radius everywhere — core of the direction.
- The "How it works" section is a full-viewport-height horizontal rail; in full-page screenshots it shows the start of the rail with the third card cut at the right edge — that is its scroll-in-progress state, not clipping.
- Stats band shows sample/illustrative data and says so in a note.
- The theme toggle is a fixed button bottom-right that may overlap content — by design.
- Auth dialog is a local demo (accounts stored in browser only).

Anything not listed is open, including whether an element should exist at all.

## Output

End your reply with exactly one fenced `json` block and nothing after it:

```json
{
  "verdict": "one sentence: what you think of this screen",
  "scores": { "non_ai_look": 0, "brutalist_fidelity": 0, "readability_hierarchy": 0, "craft_consistency": 0, "overall": 0 },
  "findings": [
    {
      "criterion": "one of: non_ai_look, brutalist_fidelity, readability_hierarchy, craft_consistency",
      "severity": "high | medium | low",
      "evidence": "file path(s) and where in the image",
      "defect": "what is wrong, concretely",
      "fix": "a concrete design change that would remove it"
    }
  ],
  "strengths": ["up to three things that already work well and must be kept"]
}
```

Use these keys for the criteria, spelled exactly: non_ai_look, brutalist_fidelity, readability_hierarchy, craft_consistency. Findings describe what the evidence shows, not guesses about code. One defect per finding.
