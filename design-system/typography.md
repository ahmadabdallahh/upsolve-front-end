# Typography — Direction 07

## Fonts

| Token | Stack | Loaded weights | Used for |
|---|---|---|---|
| `--font-body` | `'Bricolage Grotesque',system-ui,sans-serif` | 400, 500, 600, 700, 800 | Headings, body, buttons, forms |
| `--font-mono` | `'Geist Mono',monospace` | 400, 500, 600 | Kicker, meta, labels, stats, ticker, nav links, footer headings |
| `--font-icon` | `'Phosphor-Light'` | 300 | All icons via `.ph` |
| `--font-arabic` (runtime) | `'IBM Plex Sans Arabic',sans-serif` | 400, 500, 600, 700 | All Arabic text when `<html lang="ar">`; Latin falls through to Bricolage |

Google Fonts URL copied from the HTML:

```
https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;600&family=Bricolage+Grotesque:wght@400;500;600;700;800&display=swap
```

## Arabic runtime exception (app only)

`direction-07.html` stays Latin-only. The app loads IBM Plex Sans Arabic via `next/font/google` with `subsets: ['arabic']` and exposes `--font-arabic`. Under `[lang="ar"]`:

- Arabic text uses `--font-arabic`; Latin glyphs fall through to Bricolage, and `code` / `[dir="ltr"]` keeps Geist Mono.
- No `text-transform: uppercase` and no letter-spacing on Arabic — tracking breaks joined glyphs.
- Balanced size increase: body `16px → 18px` / line-height `1.7`; labels `10–11px → 12–13px` via runtime `--ar-label-size: 12.5px`; body copy `13px → 14px`; display headings `+8–10%` with line-height `1.15`; mobile clamps reduced to protect 390px layouts.
- Arabic headings use weight `700`, the family ceiling.

## Type scale (exact rules)

| Element | Size | Line-height | Weight | Tracking | Case |
|---|---|---|---|---|---|
| `h1` | `clamp(46px,6.6vw,92px)` | `.9` | 800 | `-.045em` | uppercase |
| `.cta h2` | `clamp(34px,5.6vw,72px)` | `.98` | 800 | `-.04em` | uppercase |
| `h2` (section) | `clamp(32px,4.4vw,56px)` | `.98` | 800 | `-.04em` | uppercase |
| `.panhead h2` | `clamp(28px,3.6vw,44px)` | `.98` | 800 | `-.04em` | uppercase |
| `.slide h3` | `clamp(24px,2.6vw,32px)` | `1.02` | 800 | `-.03em` | uppercase |
| `.fcard h3` | `19px` | `1.1` | 800 | `-.02em` | uppercase |
| `.auth-panel h2` | `26px` | `1.05` | 800 | `-.03em` | uppercase |
| `.lead` | `16px` | `1.6` | 400 | — | sentence |
| `.stat strong` | `clamp(28px,3.4vw,42px)` | `1` | 800 | `-.045em` | numeric |
| `.krate strong` | `44px` | `1` | 800 | `-.05em` | numeric |
| Body copy (`.fcard p`, `.slide p`, `.fdesc`) | `13px` | `1.6` | 400 | — | sentence |
| `.auth-sub` | `13px` | `1.55` | 400 | — | sentence |
| Buttons `.btn` | `12px` mono | — | 600 | `.1em` | uppercase |
| `.btn-s` / nav links / `.kicker` | `11px` mono | — | 500 | `.1em` / `.14em` | uppercase |
| `.kicker` | `11px` mono | — | 500 | `.14em` | uppercase |
| `.sidx`, ticker, meta | `10–12px` mono | — | 400–600 | `.06em`–`.14em` | uppercase |

## Special type treatments

- Headline underline: `h1 .u::after` — 8px solid `--accent` block at `bottom:.04em`; not a text-decoration.
- Numeric values use `font-variant-numeric:tabular-nums` (`.krate strong`, `.stat strong`).
- `overflow-wrap:break-word; min-width:0` on all headings to prevent overflow in grid cells.
- Mobile CTA headline override: `.cta h2{font-size:clamp(28px,8vw,38px)}` under 560px.
- Mobile menu links: `clamp(28px,8vw,44px)`, weight 800, tracking `-.03em`.

## Mono label conventions

Uppercase mono at 10–12px with wide tracking is the system's "metadata voice":

- `.kicker` → `.14em`, prefixed by a 10×10px accent square.
- `.sidx` (stat index) → `.14em`, `--muted`.
- `.khead`, `.slab`, `.fh` → `.1em` / `.14em`.
- `.trow`, `.hero-meta`, `.snote`, `.hint` → `.06em`–`.12em`.
