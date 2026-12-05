# Motion language — Luyện Là Đậu

## Character

The visual identity is **editorial / neo-brutalist**: cream paper, charcoal ink,
gold accents, hard offset shadows, one typeface. Motion should feel like
**paper and ink on a desk** — physical, decisive, quiet:

- **Crisp, not floaty.** Short durations, strong ease-out. Things arrive and settle.
- **Physical press.** The hard shadow is the "depth". Press = the element moves
  into its shadow (`translate: 2px 2px`, shadow shrinks). Hover lift = moves away
  from it (`translate: -2px -2px`, shadow grows). Never blur shadows on hover.
- **Ink, not glow.** No neon glows, no gradient shimmer, no glassmorphism blur
  transitions. Highlights are gold underlines/fills that draw in.
- **Calm during serious moments.** Interview sessions and live coding are
  high-focus: minimal motion, nothing moving near the answer box/editor.
- **Earned celebration.** Score reveal and completion moments may be richer
  (count-up, ring draw, staggered criteria) — once per flow.

## Tokens (single source of truth: `src/styles/motion.css`)

| Token | Value | Use |
| --- | --- | --- |
| `--dur-instant` | 90ms | press/active, checkbox tick |
| `--dur-fast` | 160ms | hover, focus, color/state change (= current `--interaction-duration`) |
| `--dur-base` | 240ms | dropdowns, tabs indicator, toasts in, small reveals |
| `--dur-slow` | 360ms | modals/drawers in, page content enter, accordion |
| `--dur-route` | 280ms | view transitions between routes |
| `--dur-hero` | 640ms | one authored moment: score ring, hero heading |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` (quint-ish) | default for anything entering/responding |
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | confident arrivals: modal, page, hero |
| `--ease-in` | `cubic-bezier(0.55, 0, 1, 0.45)` | exits only |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | things moving between two on-screen positions (tab indicator, reorder) |
| `--stagger` | 40ms | per item; cap total stagger at ~6 items (≈240 ms) |
| `--lift` | 2px | hover/press offset (matches control shadow step) |

`linear` only for spinners and indeterminate bars. Plain `ease` is banned for new code.

## Durations by intent

| Intent | Duration | Easing |
| --- | --- | --- |
| Immediate feedback (press, toggle) | instant–fast | ease-out |
| State change (hover, selected, error) | fast | ease-out |
| Reveal small UI (menu, tooltip, toast) | base in / fast out | ease-out-expo / ease-in |
| Overlay (modal, drawer) | slow in / base out | ease-out-expo / ease-in |
| Page/route content | route | ease-out-expo |
| Data viz (bars, ring, radar) | slow–hero | ease-out-expo |

Exit ≈ 70% of the entrance. Repeated interactions (typing, tabbing through
lists) get the shortest durations or none.

## Properties

Allowed: `transform`/`translate`/`scale`/`rotate`, `opacity`, `color`,
`background-color`, `border-color`, `box-shadow` (hard shadows only, short),
`clip-path`, `stroke-dashoffset`, `grid-template-rows` (accordion).
Avoid: `width`, `height`, `top/left`, `margin`, `padding`, `font-size`,
`filter: blur()` on large areas, `transition: all`.

## Reduced motion

`@media (prefers-reduced-motion: reduce)`: remove translation/scale/stagger
and route slides; keep opacity fades ≤ 120 ms, color changes, and progress
values (jump to final). Spinners keep spinning slower or become a pulsing dot.

## Libraries

Default: **CSS + View Transitions API + React Router `viewTransition`**.
Add [`motion`](https://motion.dev) (`motion/react`) only if one of these is
actually needed: exit animations for conditionally-rendered React nodes that CSS
can't handle cleanly (`AnimatePresence`), shared-layout animation between lists
(`layout`/`layoutId`), drag/gesture physics. If added: import from
`motion/react`, use `LazyMotion` + `domAnimation` to keep the bundle small, and
check `npm run build` size delta (report it). Never add GSAP/anime.js/Lottie
for UI transitions.
