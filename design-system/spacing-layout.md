# Spacing & Layout — Direction 07

## Container

```css
#v7 .wrap{width:100%;max-width:1280px;margin-inline:auto;padding-inline:clamp(20px,4vw,40px)}
```

- Max content width: `1280px`.
- Inline padding: `clamp(20px,4vw,40px)`.
- CTA shell is narrower: `width:min(1280px,calc(100% - 40px))`; under 560px → `calc(100% - 24px)`.
- Pinned track uses `padding-inline:max(20px,calc((100% - 1280px)/2 + 40px))` to align with `.wrap`.
- Anchor targets: `#v7 [id]{scroll-margin-top:96px}` (sticky nav is 64px).

## Vertical rhythm

| Section | Padding |
|---|---|
| `.hero-copy` / `.hero-side` | `clamp(56px,7vw,104px)` block |
| `.stats` | `clamp(72px,9vw,112px)` block |
| `.sect` (features) | `clamp(80px,10vw,136px)` block |
| `.panwrap` | `min-height:100dvh`, centered content |
| `.cta` | `clamp(80px,11vw,144px)` block |
| `footer` | `72px` top / `120px` bottom |
| `.cta-core` | `clamp(40px,6vw,76px)` |
| Mobile `.cta-core` (<560px) | `32px 22px` |

## Grids

| Region | Columns | Gap |
|---|---|---|
| `.hero-in` | `minmax(0,7fr) minmax(0,5fr)` | 0 (divided by border) |
| `.stats-in` | repeat(4,minmax(0,1fr)) | 0 (divided by borders) |
| `.rail` (features) | repeat(4,minmax(0,1fr)) | `18px` |
| `.foot` | `1.7fr 1fr 1fr 1fr` | `28px` |
| `.kgrid` (snapshot) | `1.1fr .9fr` | `16px` |
| `.bars` | repeat(7,1fr) | `5px` |
| `.auth-tabs` | `1fr 1fr` | 0 |

Asymmetry: `.fcard:nth-child(2)` and `:nth-child(4)` are offset `translateY(26px)`.

## Gaps used repeatedly

- `10px` kicker square/label, brand mark.
- `12px` button icon gap, kgoal gap.
- `14px` navbar button gap, CTA row gap, auth form rows, theme toggle.
- `16px` general small gaps.
- `18px` rail gap, hero-side gap, marquee label gap.
- `20px` panhead/track gap, ticker label gap.
- `22px` shead bottom padding, kcard core padding.
- `26px` links gap, nav gap, kcard padding-block.
- `32px` navbar gap, CTA/section spacing.
- `34px` CTA row margin-top.
- `48px` shead margin-bottom.
- `52px` button height; `38px` small button; `40px` menu button/auth tab; `46px` inputs & theme toggle; `48px` auth submit.

## Breakpoints

| Query | Changes |
|---|---|
| `max-width:980px` | Hero → 1 col with bottom border; rail → 2 cols; remove card offsets; panwrap → horizontal scroll-snap (`height:auto; padding:72px 0`); slide `flex:0 0 84vw`; footer → 2 cols; shead stacks |
| `max-width:800px` | Nav height `58px`, links/navr hidden, `.menu-btn` shown; feature card min-height `240px` |
| `max-width:560px` | CTA shell narrower; stats → 2 cols with new top/left borders; rail → 1 col; fbot stacks; buttons `padding-inline:18px`; CTA h2 override |
| `max-width:480px` | `.auth-core{padding:24px}` |
| GSAP `min-width:981px` | `.is-pinned` enables pinned horizontal scroll for `.pantrack`; native horizontal scrolling remains the fallback |

## Visible column grid

```css
body::before{content:"";position:fixed;inset:0;z-index:0;pointer-events:none;
  background-image:repeating-linear-gradient(90deg,var(--grid-line) 0 1px,transparent 1px 8.3333%)}
```

That is twelve 8.3333% columns with a 1px line. All content sits at `#v7{z-index:1}`.

## Overflow

`html` and `body` both use `overflow-x:clip`. `.panwrap` defaults to `overflow-x:auto` with scroll snap and a labeled keyboard-focusable region. Desktop GSAP adds `.is-pinned` (`overflow:hidden`); reduced motion, missing GSAP, and match-media cleanup retain native access. Mobile uses `scrollbar-width:none`.
