# Borders, Surfaces & Shadows — Direction 07

## Radii

`--r-outer:0px; --r-inner:0px`. Nothing is rounded. Even focus rings and inputs use `border-radius:0`. This is deliberate: brutalist, hard-edged.

## Rules

- Every outer boundary: `1px solid var(--line-2)` (`#4A4A4A` dark, `#1A1A1A` light).
- Every internal divider: `1px solid var(--line)` (`#333333` dark, same as line-2 light).
- Nav bottom, section tops/bottoms, marquee top/bottom, footer top all use `--line-2`.
- Bordered grids (stats, footer headings, ticker labels) share borders so cells read as one block.

## Surfaces (dark → light)

| Layer | Dark | Light |
|---|---|---|
| page | `#101010` | `#F2F0EA` |
| surface | `#161616` | `#FFFFFF` |
| surface-2 | `#1B1B1B` | `#EBE8E0` |
| elev | `#202020` | `#E2DFD6` |

## Hard shadows

```css
--shadow-hard:8px 8px 0 rgba(0,0,0,.55);         /* dark */
--shadow-hard-accent:8px 8px 0 var(--accent);
/* light override */
--shadow-hard:8px 8px 0 rgba(17,17,17,.9);
```

Zero blur, hard offset. Used by `.kcard`, `.cta-shell`, `.auth-modal` (12px offset), and hover states.

- `.kcard:hover` → `box-shadow:12px 12px 0 var(--accent)`.
- `.fcard:hover`, `.slide:hover` → `var(--shadow-hard-accent)`.
- Primary button hover → `4px 4px 0 var(--text)`.
- Theme toggle → `4px 4px 0` with a theme-specific dark ink.

Buttons/cards lift by `translate(-3px,-3px)` or `translate(-4px,-4px)` on hover and reset on `:active`.

## Grid overlay

`body::before` paints a fixed, non-interactive repeating linear gradient: 1px line then transparent for `8.3333%` — twelve columns. Colour from `--grid-line` (`rgba(255,255,255,.045)` / `rgba(17,17,17,.06)`).

## Fade masks

`.marq::before/::after` are 72px-wide gradients from `--surface` to transparent, masking the ticker edges. Not glass — purely a fade.

## Legend

| Name | Value | Where |
|---|---|---|
| outer border | `1px var(--line-2)` | cards, nav, buttons, inputs, modal |
| inner rule | `1px var(--line)` | card internals, grid dividers |
| accent block | `--accent` solid | underline, icon box, counter badge, CTA |
| offset shadow | `8px 8px 0` | resting cards |
| accent shadow | `8px 8px 0 var(--accent)` | hover cards |
| no radius | `0px` | everything |
