# Components — Direction 07

Class names are copied from `direction-07.html`. Scope: most rules are prefixed `#v7`.

## Buttons `.btn`

Square, mono, uppercase. Height `52px`, padding `0 24px`, border `1px solid var(--line-2)`, radius `0`, font `600 12px var(--font-mono)`, tracking `.1em`.

| Variant | Rule |
|---|---|
| `.btn-p` | `background:var(--accent); border-color:var(--accent); color:var(--on-accent)` |
| `.btn-g` | `background:var(--surface); color:var(--text)` |
| `.btn-s` | height `38px`, padding `0 16px`, font `11px` |
| `.btn-ico` | `26×26px` grid, `background:currentColor` |

Interactions:

- `.btn-p:hover` → `translate(-3px,-3px)` + `4px 4px 0 var(--text)`.
- `.btn-g:hover` → `background:var(--text); color:var(--bg); border-color:var(--text)`.
- `.btn:active` → reset transform, no shadow.
- CTA variant: `#v7 .cta .btn` uses `background:var(--on-accent); color:var(--accent)`; its icon block inverts.

## Nav

- `header`: sticky `top:0`, `z-index:40`, `background:var(--bg)`, `border-bottom:1px solid var(--line-2)`.
- `.navbar`: flex, `height:64px`, `gap:32px`.
- `.brand`: uppercase, `15px`, weight 800, tracking `-.02em`. `.mark` is a `26×26px` accent square with a 15px icon.
- `.links`: flex, `gap:26px`; links are `11px` mono, `--text2`, hover → `--accent`.
- `.navr`: `margin-left:auto`, `gap:14px`.
- `.mobile-menu`: fixed full-screen overlay, `display:grid` when `.is-open`, links stagger in via `transition-delay` `.05s`–`.3s`.

## Snapshot card `.kcard`

Hero-side data card: `1px solid var(--line-2)`, `background:var(--surface)`, `box-shadow:var(--shadow-hard)`. Hover → `translate(-4px,-4px)` + `12px 12px 0 var(--accent)`.

Inside: `.khead` meta row → `.krate` (44px number + `--ok` delta chip) → `.kspark` (sparkline SVG, 52px tall) → `.kgrid` (bars + weekly goal donut + topic progress lines).

## Ticker `.marq`

`border-block:1px solid var(--line-2)`, `background:var(--surface)`, `padding:14px 0`. Fade masks at both ends via `::before/::after` gradients. `.mtrack` is `width:max-content` animated by `@keyframes mq` (`translateX(-50%)`, `44s linear infinite alternate`); hover pauses. Labels `12px` mono, tracking `.12em`, separated by `8px` accent squares.

## Stats `.stats`

Four cells in a bordered grid. `.stat` has `padding:26px 24px`, `border-left:1px solid var(--line)`, first child no left border. `.sidx` is the index label; number is heavy tabular. Numbers count up via GSAP on scroll.

## Feature cards `.fcard`

`1px solid var(--line-2)`, `background:var(--surface)`. Card 3 uses `--surface-2`. Each has:

- `.fcard::after` counter badge `01`–`04` in `--elev` at top-right.
- `.fic`: `44×44px` bordered accent icon box, pushed to top by `margin-bottom:auto`.
- `.fcard h3` then `.fcard p`.
- Hover → `translate(-4px,-4px)` + `var(--shadow-hard-accent)`; offset cards keep their Y offset on hover.

## Pinned steps `.panwrap` / `.slide`

- `.panwrap`: `min-height:100dvh`, `--surface-2` background, bordered top/bottom.
- `.slide`: `flex:0 0 min(520px,74vw)`, `1px solid var(--line-2)`, `background:var(--surface)`.
- `.slide::before` counter badge in `--accent` with `--on-accent` text; exactly `01`, `02`, `03` (the counter increments on `.slide`, not its pseudo-element).
- `.slide-core`: `min-height:300px`, flex column, `justify-content:space-between`.
- `.sline`: 3px `--elev` rule with a 38% accent progress segment.
- Hover → `translate(-4px,-4px)` + accent hard shadow.

## Closing CTA `.cta-shell`

Accent block: `background:var(--accent)`, `color:var(--on-accent)`, `box-shadow:var(--shadow-hard)`. Kicker square and button invert to `--on-accent`. Headline `clamp(34px,5.6vw,72px)`.

## Footer

`background:var(--surface)`, four columns. `.fh` headings are `11px` mono `--muted` with a bottom rule. `.foot ul` gap `10px`. Links `--text2`, hover `--accent`. `.fbot` bottom bar with top rule, `11px` mono `--muted`, split across two spans.

## Auth dialog `.auth-backdrop` / `.auth-modal`

- Backdrop: fixed, `z-index:600`, `background:color-mix(in srgb,var(--bg) 88%,transparent)`, fades in.
- Modal: `max-width:460px`, `1px solid var(--line-2)`, `background:var(--surface)`, hard shadow, `12px 12px 0`; a 6px accent bar sits on top of `.auth-core`.
- `.auth-tabs`: two cells, `background:var(--bg)`; active tab = accent fill.
- Inputs: `46px`, `1px solid var(--line-2)`, `background:var(--bg)`, radius `0`; focus `outline:2px solid var(--accent)`; invalid border `--danger`.
- `.pw-toggle`: absolute in the input's right edge.
- `.auth-submit`: full width, `48px`, accent fill, same hard-shadow hover as `.btn-p`.
- `.auth-status`: `.ok` = green tinted + green border; `.info` = `--elev` + `--text2`.
- Login submits `{identifier,password}` in production; identifier accepts username or email. Login password is required and capped at 72 UTF-8 bytes.
- Signup submits `{username,email,password}`: username is 3–32 letters/digits/underscores, email is at most 254 characters, and password is 12–72 UTF-8 bytes. Production normalizes username and email to lowercase.
- Confirm password is compared only in the client and is never sent or stored. Terms and Remember me are not in the MVP; the login form links to `/forgot-password` and the signup flow links to password recovery. Google login buttons and the email-OTP two-factor step share the auth card layout.
- The shared modal and dedicated `/login` `/signup` forms use the same Zod schemas. Production follows signup → verify email → login → dashboard.
- Demo-only auth: accounts and session live in `localStorage`; passwords are stored as salted SHA-256. Demo signup signs in immediately instead of simulating verification.

## Theme toggle `#theme-toggle`

Fixed bottom-right (`right:20px`, `bottom:calc(20px + env(safe-area-inset-bottom,0px))`), `z-index:500`. `46px` tall, mono 11px uppercase, `box-shadow:4px 4px 0 rgba(0,0,0,.5)` (dark) / `rgba(17,17,17,.85)` (light). Moon shown in dark, sun in light; decorative glyphs use `aria-hidden="true"`.

## Application components

These reuse the same tokens and primitives on `/dashboard` and `/reports/[analysisId]`; they are not a second visual system. Route composition lives in `routes.md`, and asynchronous behavior lives in `states.md`.

### Handle form and progress

- Reuse `.auth-field`, `.btn`, and `.auth-status`. The Codeforces handle accepts 3–24 letters, digits, underscores, or hyphens. Keep validation and server errors beside the field.
- Analysis progress stays inline below the form. Use a labeled `<progress max="100">`, a mono stage label, and a flat 3px accent track. Progress represents pipeline boundaries, not elapsed time.
- Show streamed section previews in bordered `--surface` panels. Do not style interim sections as a saved partial report; only `complete` confirms persistence.

### Status badges and messages

- Status badges are square bordered mono labels, not pills: pending `--muted`, processing `--accent`, completed `--ok`, failed `--danger`, cancelled `--muted`.
- Use text and an icon in addition to color. Disconnected uses `--warn` and an inline `role="alert"`; it does not use the failed status.
- Empty, error, and success messages occupy the content region they describe. Keep loaded content visible during background refresh or pagination errors.

### Tables and Recharts

- Use semantic `<table>` with `<th scope="col">`, tabular numerals, 1px internal rules, and `--surface` rows. Wrap narrow-screen tables in a labeled keyboard-focusable horizontal-scroll region.
- Recharts uses flat accent bars/lines, `--text2` labels, `--line` grid strokes, and square tooltip surfaces. Do not add glow, rounded bars, or additional accent hues.
- Give each chart a visible heading, short text summary, and accessible data table. Use Recharts `accessibilityLayer`; color never carries the only meaning.

### Loading and actions

- Skeletons preserve final row/card dimensions with `--elev` blocks and a subtle opacity pulse, not a gradient shimmer. Mark skeleton visuals `aria-hidden="true"` and expose one loading status.
- Only action buttons use the Lucide `Loader2` spinner. Keep the button label visible, set `aria-busy="true"`, disable duplicate submission, and retain the label's width where possible.
- Initial route/history loads use skeletons; Analyze, retry, resend, login, signup, logout, and Load more use their own pending action state.
