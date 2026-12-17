# Motion — Direction 07

## Easing

`--ease:cubic-bezier(.32,.72,0,1)` — used on all transform/opacity transitions. Colour transitions use `linear`.

## CSS transitions

| Element | Properties | Duration / timing |
|---|---|---|
| `body` | `background-color`, `color` | `.2s linear` |
| `header`, `.marq`, `.panwrap`, `footer` | `background-color` | `.2s linear` |
| nav links / signin | `color` | `.15s linear` |
| `.btn`, `.kcard`, `.fcard`, `.slide`, `#theme-toggle` | `transform`, `box-shadow`, `background-color`, `color`, `border-color` | `.15s` or `.2s` var(--ease) |
| mobile menu links | `opacity`, `transform` | `.5s var(--ease)` with stagger `.05s`–`.3s` |
| `.auth-backdrop` | `opacity` | `.25s linear` |
| `.auth-modal` | `transform` (14px → 0) | `.3s var(--ease)` |

## Keyframes

```css
@keyframes mq{to{transform:translateX(-33.3333%)}}
@keyframes mq-rtl{to{transform:translateX(33.3333%)}}
.mtrack{display:flex;width:max-content;animation:mq 30s linear infinite}
.mtrack:hover,.mtrack:focus-within{animation-play-state:paused}
:where([lang="ar"]) .mtrack{animation-name:mq-rtl}
```

The track contains three identical groups and `±33.3333%` is one group width, so the loop is seamless on any viewport. LTR travels left; RTL travels right without mirroring glyphs. Reduced motion disables the animation.

## GSAP effects (3.12.5 + ScrollTrigger)

Registered only when both globals exist. Each uses `scrollTrigger:{start:'top 92%',once:true}` style triggers unless noted.

| Effect | Target | Detail |
|---|---|---|
| Count-up | `[data-count]` | proxy 0 → target, `1.5s power3.out`; respects `data-plain`; sets `aria-label` to final text |
| Fade + lift | `.rv` | `opacity:0, y:28`, `0.9s power3.out`, `immediateRender:false` |
| Bars grow | `.bars i` | `scaleY:0`, `0.7s power3.out`, stagger `.045s` |
| Rings draw | `.pring` | `strokeDashoffset` from full length → original offset, `1.2s power3.out` |
| Sparkline draw | `.pline` | `getTotalLength()` → dasharray, offset → 0, `1.3s power3.out` |
| Horizontal pin | `.pantrack` | `gsap.matchMedia` `(min-width:981px)`, pin `.panwrap`, `start:'top 64px'`, `end:'+='+dist()`, `scrub:0.6`, `anticipatePin:1`, `invalidateOnRefresh:true`; tween `x` is `-dist()` in LTR and `+dist()` in RTL, read from `document.documentElement.dir` at refresh time |

Re-measure on `window.load` and `document.fonts.ready` via `ScrollTrigger.refresh()`. The hook also re-runs and reverts on locale change so the tween sign follows the new direction.

The steps scroller is natively horizontal by default. GSAP adds `.is-pinned` only for its desktop enhancement; reduced motion, missing GSAP, and match-media cleanup remove that mode so every slide remains reachable without animation.

## Application motion

- Landmark motion is direction-aware: CSS uses logical `inset-inline` / `padding-inline`, and GSAP flips only the horizontal tween sign under `dir="rtl"`. Never mirror text with `scaleX(-1)`.
- Use GSAP/ScrollTrigger on the landing page only. Dashboard, auth, verification, and report screens use CSS transitions for theme, hover, focus, disclosure, and inline status changes.
- Do not introduce route-exit choreography or scroll pinning into app screens. Streamed stages update in place without moving the handle form or history.
- Lucide `Loader2` rotates only for pending actions. Skeletons use opacity pulses rather than a shimmer gradient.
- Recharts may animate initial values with `isAnimationActive`; disable it for reduced motion. Never animate a fresh fetch as if it were new analysis progress.

## Reduced motion

```css
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;
    transition-duration:.001ms!important;scroll-behavior:auto!important}
  .mobile-menu a{opacity:1;transform:none}
}
```

JS also checks `matchMedia('(prefers-reduced-motion: reduce)')` and skips all GSAP animation when true. Apply the same media query at the application root, stop skeleton/spinner animation, and pass `isAnimationActive={false}` to Recharts. Static progress, labels, and spinners must still communicate state.
