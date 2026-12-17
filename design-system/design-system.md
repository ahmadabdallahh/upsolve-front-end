# Design System — Upsolve

Direction 07: **Editorial Brutalist** is canonical. Source of truth: `direction-07.html`.
`kinetic.html` is a historical direction, not a second implementation contract.
Every value below is copied from that file. Do not invent new tokens here — update the HTML first, then this doc.

## Principles

- Flat surfaces. No glass, no glow, no gradients on UI (only the sparkline fill uses a gradient).
- Hard 1px rules define every boundary. Radius is `0` everywhere.
- One accent (`--accent`) carries all emphasis: underline, active tab, focused input, hover shadow, CTA block.
- Visible 12-column grid overlay on the body.
- Offset "hard" shadows, never soft blur.
- Uppercase mono for labels/meta; tight, heavy display type for headings.
- Arabic runtime exception: Arabic text uses IBM Plex Sans Arabic without uppercase or tracking, and types are scaled up; see `typography.md`. The Latin-only `direction-07.html` prototype is unchanged.

## Token groups

| Group | File | Contents |
|---|---|---|
| Colour | `color-schema.md` | Dark/light hex values, semantic roles, contrast pairing |
| Type | `typography.md` | Fonts, weights, type scale, letter-spacing |
| Space & layout | `spacing-layout.md` | Containers, gaps, section rhythm, breakpoints |
| Components | `components.md` | Buttons, cards, nav, modal, ticker, footer |
| Borders & shadows | `borders-shadows.md` | Rules, radii, hard shadows, grid overlay |
| Motion | `motion.md` | Easing, transitions, GSAP effects, reduced motion |
| Icons | `icons.md` | Phosphor Light set and `.ph` usage |
| Accessibility | `accessibility.md` | Focus, ARIA, reduced motion, contrast |
| Routes & screens | `routes.md` | Public/auth routes, dashboard, full report |
| Data & feedback states | `states.md` | SSE, disconnect polling, history, skeletons, spinners |

## Theme mechanism

- Default = dark via `:root`. Light via `[data-theme='light']` on `<html>`.
- Saved theme applied **before first paint** by an inline script reading `localStorage.theme`.
- Toggle button `#theme-toggle` writes `theme` to `localStorage` and updates `<meta name="theme-color">`.
- `meta theme-color`: `#101010` dark, `#F2F0EA` light.
- `meta color-scheme`: `dark light`.

## Core token block (copy verbatim)

```css
:root{
  --bg:#101010; --surface:#161616; --surface-2:#1B1B1B; --elev:#202020;
  --line:#333333; --line-2:#4A4A4A;
  --text:#F2F0EA; --text2:#A9A69C; --muted:#8A877E;
  --accent:#FF4B1F; --accent-ink:#101010;
  --ok:#3DDC84; --warn:#F5B94A; --danger:#FF6B6B;
  --grid-line:rgba(255,255,255,.045);
  --shadow-hard:8px 8px 0 rgba(0,0,0,.55);
  --shadow-hard-accent:8px 8px 0 var(--accent);
  --glass:var(--surface);
  --on-accent:#101010;
  --font-body:'Bricolage Grotesque',system-ui,sans-serif;
  --font-mono:'Geist Mono',monospace;
  --font-icon:'Phosphor-Light';
  --ease:cubic-bezier(.32,.72,0,1);
  --r-outer:0px; --r-inner:0px;
  color-scheme:dark;
}
[data-theme='light']{
  --bg:#F2F0EA; --surface:#FFFFFF; --surface-2:#EBE8E0; --elev:#E2DFD6;
  --line:#1A1A1A; --line-2:#1A1A1A;
  --text:#111111; --text2:#45433D; --muted:#666359;
  --accent:#C03000; --accent-ink:#FFFFFF;
  --ok:#0F7A3D; --warn:#8A5A00; --danger:#B3261E;
  --grid-line:rgba(17,17,17,.06);
  --shadow-hard:8px 8px 0 rgba(17,17,17,.9);
  --shadow-hard-accent:8px 8px 0 var(--accent);
  --glass:var(--surface);
  --on-accent:#FFFFFF;
  --font-body:'Bricolage Grotesque',system-ui,sans-serif;
  --font-mono:'Geist Mono',monospace;
  --font-icon:'Phosphor-Light';
  --ease:cubic-bezier(.32,.72,0,1);
  --r-outer:0px; --r-inner:0px;
  color-scheme:light;
}
```

## Global resets

```css
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;overflow-x:clip;scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--text);font-family:var(--font-body);
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
  overflow-x:clip;min-width:0;transition:background-color .2s linear,color .2s linear}
img,svg{display:block;max-width:100%}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
h1,h2,h3,p{margin:0}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:0}
::selection{background:var(--accent);color:var(--on-accent)}
.ph{font-family:var(--font-icon);font-weight:300;line-height:1}
```

## External assets

- Fonts: Google Fonts — `Bricolage Grotesque` (400/500/600/700/800), `Geist Mono` (400/500/600).
- Icons: Phosphor Light for interface glyphs (`@phosphor-icons/web@2.1.1` in the prototype, `@phosphor-icons/react` in app code). Lucide `Loader2` is used only for action spinners.
- Motion: GSAP `3.12.5` + `ScrollTrigger` (jsdelivr prototype) on landing. All animation degrades gracefully when absent. App screens use CSS transitions; reduced motion applies everywhere.
