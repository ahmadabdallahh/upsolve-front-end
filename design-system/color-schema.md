# Color Schema — Direction 07

Dark and light palettes copied verbatim from `direction-07.html`. Single accent per theme. No secondary accent.

## Dark palette (default, `:root`)

| Token | Hex | Role |
|---|---|---|
| `--bg` | `#101010` | Page background |
| `--surface` | `#161616` | Cards, nav, footer, marquee, modal |
| `--surface-2` | `#1B1B1B` | Spark chart bg, alt feature card, pinned section |
| `--elev` | `#202020` | Track lines, number badges, disabled submit |
| `--line` | `#333333` | Fine internal rules |
| `--line-2` | `#4A4A4A` | Outer borders, nav bottom, button borders |
| `--text` | `#F2F0EA` | Headings, primary text |
| `--text2` | `#A9A69C` | Body copy, secondary labels |
| `--muted` | `#8A877E` | Meta, indices, footer bottom; AA on every dark surface |
| `--accent` | `#FF4B1F` | All emphasis |
| `--accent-ink` | `#101010` | Legacy accent ink token |
| `--on-accent` | `#101010` | Text/icon on accent surfaces |
| `--ok` | `#3DDC84` | Positive delta, success status |
| `--warn` | `#F5B94A` | Warning |
| `--danger` | `#FF6B6B` | Error state, invalid field |
| `--grid-line` | `rgba(255,255,255,.045)` | Column grid overlay |
| `--shadow-hard` | `8px 8px 0 rgba(0,0,0,.55)` | Card/CTA offset shadow |
| `--shadow-hard-accent` | `8px 8px 0 var(--accent)` | Hover offset shadow |
| `--glass` | `var(--surface)` | Legacy glass alias (solid, not translucent) |

## Light palette (`[data-theme='light']`)

| Token | Hex | Role |
|---|---|---|
| `--bg` | `#F2F0EA` | Page background |
| `--surface` | `#FFFFFF` | Cards, nav, footer, marquee, modal |
| `--surface-2` | `#EBE8E0` | Spark chart bg, alt feature card, pinned section |
| `--elev` | `#E2DFD6` | Track lines, number badges, disabled submit |
| `--line` | `#1A1A1A` | Fine internal rules |
| `--line-2` | `#1A1A1A` | Outer borders, nav bottom, button borders |
| `--text` | `#111111` | Headings, primary text |
| `--text2` | `#45433D` | Body copy, secondary labels |
| `--muted` | `#666359` | Meta, indices, footer bottom; AA on every light surface |
| `--accent` | `#C03000` | All emphasis (darker for small-text contrast on light) |
| `--accent-ink` | `#FFFFFF` | Legacy accent ink token |
| `--on-accent` | `#FFFFFF` | Text/icon on accent surfaces |
| `--ok` | `#0F7A3D` | Positive delta, success status |
| `--warn` | `#8A5A00` | Warning |
| `--danger` | `#B3261E` | Error state, invalid field |
| `--grid-line` | `rgba(17,17,17,.06)` | Column grid overlay |
| `--shadow-hard` | `8px 8px 0 rgba(17,17,17,.9)` | Card/CTA offset shadow |
| `--shadow-hard-accent` | `8px 8px 0 var(--accent)` | Hover offset shadow |
| `--glass` | `var(--surface)` | Legacy glass alias |

## Contrast pairings (as used)

- Primary text `--text` on `--bg` / `--surface` / `--surface-2`.
- Secondary `--text2` on the same surfaces.
- Meta `--muted` on the same surfaces.
- `--on-accent` on `--accent`: used by `.btn-p`, `.cta-shell`, `.auth-tab[aria-selected]`, `.auth-submit`, `.slide::before`.
- `--accent` text on `--surface`: kicker square, `.fic`, `.slab`, `.btn` hover icon, links hover.
- `--ok` text and border on transparent for `.krate em`.
- Error: `--danger` border + `color-mix(in srgb, var(--danger) 25%, transparent)` focus ring.
- Status backgrounds use `color-mix(in srgb, var(--ok) 12%, transparent)`.
- Auth backdrop: `color-mix(in srgb, var(--bg) 88%, transparent)`.

### AA checks for small text

- Dark `--muted` reaches 4.54:1 on `--elev`, its lowest approved dark-surface ratio.
- Light `--muted` reaches 4.51:1 on `--elev`, its lowest approved light-surface ratio.
- Light `--accent` reaches 4.68:1 on `--surface-2`; use it on `--elev` for icons and borders, not small text.
- White on light `--accent` is 5.73:1. The CTA's 85%-opacity white copy reaches 4.53:1.
- Keep normal-size text at 4.5:1 or higher; do not rely on a bold weight to rescue a failing value.

## Hardcoded colors (do NOT theme automatically)

These are literal hex values in the SVG markup; they stay the same in both themes:

- Sparkline gradient stops: `#FF4B1F` at `.28` opacity → `#FF4B1F` at `0`.
- Sparkline stroke: `#FF4B1F`.
- Donut track circle: `#333333`.
- Donut progress circle: `#FF4B1F`.

CSS overrides exist for the strokes (`.pline{stroke:var(--accent)}`, `.pring{stroke:var(--accent)}`, `stop:first-of-type{stop-color:var(--accent)}`), so themed output follows the CSS. The inline attributes are only a fallback.

## Theme chrome

- `<meta name="color-scheme" content="dark light">`.
- `<meta name="theme-color" id="theme-color">` = `#101010` dark / `#F2F0EA` light, updated by JS on toggle.
- `color-scheme:dark` in `:root`, `color-scheme:light` in `[data-theme='light']`.
