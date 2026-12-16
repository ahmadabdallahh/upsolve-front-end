# Icons — Direction 07

Interface glyphs use Phosphor **Light**. The HTML prototype loads `@phosphor-icons/web@2.1.1`:

```
https://unpkg.com/@phosphor-icons/web@2.1.1/src/light/style.css
```

Production React uses the installed `@phosphor-icons/react` package with `weight="light"`. Do not mix Regular, Bold, or Fill into the interface.

## Usage

```css
.ph{font-family:var(--font-icon);font-weight:300;line-height:1}
```

`--font-icon:'Phosphor-Light'`. Markup pattern:

```html
<i aria-hidden="true" class="ph ph-light ph-lightning"></i>
```

The `ph-light` class selects the light weight; `.ph` sets the font family.

## Icon map (exact classes used)

| Icon class | Location |
|---|---|
| `ph-lightning` | Brand mark (nav and footer) |
| `ph-arrow-right` | Primary CTA buttons |
| `ph-activity` | Feature card 01 — Performance Analytics |
| `ph-list-checks` | Feature card 02 — Smart Problem Tracking |
| `ph-brain` | Feature card 03 — Skill Intelligence |
| `ph-lightbulb` | Feature card 04 — Training Insights |
| `ph-link` | Step 01 — Connect |
| `ph-chart-line` | Step 02 — Analyze |
| `ph-trend-up` | Step 03 — Improve |
| `ph-github-logo` | Footer Source link |
| `ph-moon` | Theme toggle (visible in dark) |
| `ph-sun` | Theme toggle (visible in light) |
| `ph-x` | Auth dialog close button |

## Sizes in use

| Context | Size |
|---|---|
| Brand mark (`i`) | `15px` (footer brand `13px`) |
| Buttons `.btn-ico i` | inherits `26px` box, mono-scale |
| Feature `.fic i` | `22px` inside `44×44px` bordered box |
| Steps `.slab i` | `20px` |
| Auth close `i` | `18px` |
| Theme toggle `i` | `17px` |
| Footer `.gh i` | `17px` |

Colour follows context: `--accent` in `.fic`, `--on-accent` inside accent buttons, `--text` in the theme toggle, `--text2` for close/footer default.

## Application glyphs

Use the same Phosphor Light family on auth, dashboard, verification, history, and reports: `ph-envelope-simple` for verification, `ph-arrow-clockwise` for retry, `ph-check-circle` for completed/success, `ph-warning-circle` for disconnected/failed, `ph-clock` for pending/processing, and `ph-x-circle` for cancelled. Glyphs are decorative when adjacent text names the state; icon-only controls retain an accessible label.

## Action spinner: Lucide Loader2 only

The sole Lucide icon is `Loader2`, and it is reserved for pending actions such as Analyze, login, signup, resend, retry, logout, and Load more. Do not use it as a general status icon or initial-page loader; those use Phosphor glyphs and skeletons respectively.

```tsx
import { Loader2 } from "lucide-react";

<button type="submit" aria-busy="true" disabled>
  <Loader2 className="action-spinner" aria-hidden="true" />
  Analyzing…
</button>
```

Keep the text label visible and the button's dimensions stable. Rotation follows the global reduced-motion contract; the static loader and label still communicate a pending action.
