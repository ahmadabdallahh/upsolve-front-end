# Accessibility — Direction 07

Features present in `direction-07.html`. Keep them when porting the design.

## Focus & selection

```css
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:0}
::selection{background:var(--accent);color:var(--on-accent)}
```

Inputs use `outline:2px solid var(--accent); outline-offset:0` plus `border-color:var(--accent)` on focus. No outline is removed without a replacement.

## Semantics

- One `<h1>` per route: hero on landing, route title on standalone pages; `<h2>` for sections and `<h3>` for cards/steps.
- A Skip to content link targets `<main id="main-content" tabindex="-1">`.
- `<nav aria-label="Primary">` and `<nav aria-label="Mobile primary">`.
- Snapshot card is `role="img"` with a full `aria-label` describing all data.
- Decorative charts/bars/marquee and Phosphor glyphs use `aria-hidden="true"`.
- Auth dialog: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` switched between login/signup titles, plus `aria-describedby="auth-note"`.
- Tabs: `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, `aria-labelledby`, roving `tabindex` and arrow-key support.
- Panels: `role="tabpanel"`, `hidden` toggled.
- Inputs: `<label for>` pairing, `autocomplete` tokens, `required`, `aria-invalid` on error, and error IDs referenced by `aria-describedby`.
- Password Show/Hide buttons expose `aria-controls` and `aria-pressed`; visible text and `aria-label` change together.
- Status regions: `role="status"`, `aria-live="polite"`.
- Theme toggle and menu button update `aria-label`/`aria-expanded`/`aria-controls`/`title`.
- Landing theme and language toggles are persistent header controls (46px targets) on desktop and mobile, not a floating badge; focus outline stays visible.
- Dashboard progress uses a labeled `<progress>` plus one polite status region; disconnected uses `role="alert"`. Do not announce every streamed section.
- Report charts have headings and equivalent tables. Tables use scoped headers, and responsive horizontal-scroll wrappers are labeled and keyboard-focusable.

## Keyboard

- `Escape` closes the mobile menu or the auth dialog.
- Tab is trapped inside the auth modal; focus returns to the last focused element on close.
- Tabs respond to Left/Right arrows.
- Focus is moved to the first input when a panel opens.
- Mobile menu closes on backdrop click or any link click; body scroll is locked while open.
- The steps scroller is a labeled `tabindex="0"` region. Without GSAP pinning, desktop and mobile users can reach every slide through native horizontal scrolling and arrow keys.
- RTL motion keeps DOM and tab order unchanged; only the ticker direction and pinned tween sign flip. The marquee copy is `aria-hidden`, so screen readers hear topics once.
- Skip to content moves focus to the main region without adding permanent layout chrome.

## Reduced motion

- CSS media query collapses all animation/transition/scroll-behavior to ~0.
- Mobile menu links become fully visible with no transform.
- JS skips every GSAP effect when `prefers-reduced-motion: reduce`; the steps remain available through native horizontal scroll.
- Application screens use CSS transitions only. Disable Recharts animation and stop skeleton/action-spinner motion under the same preference; loading and progress remain understandable when static.

## Contrast notes

- Dark: `#F2F0EA` on `#101010` and `#A9A69C` / `#8A877E` on dark surfaces. Muted text is at least 4.54:1, including on `--elev`.
- Light: `#111111` on `#F2F0EA`, `#45433D` / `#666359` on light surfaces. Muted text is at least 4.51:1, including on `--elev`.
- Accent dark `#FF4B1F` with ink `#101010`; accent light `#C03000` with ink `#FFFFFF`. Light accent text passes AA on `--bg`, `--surface`, and `--surface-2`; white on light accent is 5.73:1.
- Success, warning and danger each have separate dark/light values tuned for their surface.
- Status messages pair tinted backgrounds with matching text and border colour.

## Caveat for ports

- The auth flow is explicitly demo-only (`localStorage`, salted SHA-256). Do not ship it as real authentication. Production uses signup → verify email → login → dashboard with an HttpOnly session cookie.
- Keep the standalone routes and modal on the same schemas and accessibility behavior; a deep link must not lose labels, error associations, pending states, or focus management.
