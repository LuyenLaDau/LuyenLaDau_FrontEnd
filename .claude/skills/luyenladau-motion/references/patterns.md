# Motion patterns (copy-ready)

Adapt selectors to the existing BEM classes; keep `#root` scoping consistent
with `src/styles/interactions.css`.

## §1 Tokens — `src/styles/motion.css`

```css
:root {
  --dur-instant: 90ms;
  --dur-fast: 160ms;
  --dur-base: 240ms;
  --dur-slow: 360ms;
  --dur-route: 280ms;
  --dur-hero: 640ms;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.55, 0, 1, 0.45);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --stagger: 40ms;
  --lift: 2px;
}
```

In `src/main.tsx`, import it **before** `./styles/interactions.css`.
Then in interactions.css: `--interaction-duration: var(--dur-fast);` and
replace `ease` with `var(--ease-out)`.

## §2 Global reduced motion (end of motion.css)

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    scroll-behavior: auto !important;
  }
  /* Keep meaningful, non-spatial feedback */
  #root :is(.motion-fade) { transition: opacity 120ms linear !important; }
  /* Spinners stay understandable */
  #root :is(.animate-spin, [class*="__spin"]) { animation: spin 1.6s linear infinite !important; }
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}
```

Note: the blanket rule is a safety net; per-component rules should still
express intent (remove translate, keep fade).

## §3 Physical press & lift (neo-brutalist shadow)

```css
#root .btn-gold, #root [class*="__btn"] {
  transition: translate var(--dur-fast) var(--ease-out), box-shadow var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
@media (hover: hover) and (pointer: fine) {
  #root .btn-gold:hover { translate: calc(var(--lift) * -1) calc(var(--lift) * -1); box-shadow: var(--shadow-control-raised); }
}
#root .btn-gold:active {
  translate: var(--lift) var(--lift);
  box-shadow: 0 0 0 var(--color-primary);
  transition-duration: var(--dur-instant);
}
```

Pointer target stability: lift is only 2px, so the cursor stays on the
button. For larger cards, lift the inner `::before`/content, not the hit box.

## §4 Content enter (replace ad-hoc `fadeInUp`)

```css
@keyframes lld-enter { from { opacity: 0; translate: 0 8px; } }
.motion-enter { animation: lld-enter var(--dur-slow) var(--ease-out-expo) both; }
.motion-stagger > * { animation: lld-enter var(--dur-slow) var(--ease-out-expo) both; }
.motion-stagger > :nth-child(1) { animation-delay: 0ms; }
.motion-stagger > :nth-child(2) { animation-delay: calc(var(--stagger) * 1); }
.motion-stagger > :nth-child(3) { animation-delay: calc(var(--stagger) * 2); }
.motion-stagger > :nth-child(4) { animation-delay: calc(var(--stagger) * 3); }
.motion-stagger > :nth-child(5) { animation-delay: calc(var(--stagger) * 4); }
.motion-stagger > :nth-child(n+6) { animation-delay: calc(var(--stagger) * 5); }
```

Use on first render of a page's main sections or a fetched list — not on
every re-render or pagination. 8px travel, never more than 16px.

## §5 Modal / dialog enter + exit (CSS only)

Prefer native `<dialog>` or keep the element mounted while closing:

```css
.lld-modal { transition: opacity var(--dur-base) var(--ease-in), scale var(--dur-base) var(--ease-in), display var(--dur-base) allow-discrete, overlay var(--dur-base) allow-discrete; opacity: 0; scale: 0.97; }
.lld-modal[open] { opacity: 1; scale: 1; transition-timing-function: var(--ease-out-expo); transition-duration: var(--dur-slow); }
@starting-style { .lld-modal[open] { opacity: 0; scale: 0.97; } }
.lld-modal::backdrop { background: rgb(28 28 28 / 0); transition: background var(--dur-base) var(--ease-out), display var(--dur-base) allow-discrete, overlay var(--dur-base) allow-discrete; }
.lld-modal[open]::backdrop { background: rgb(28 28 28 / 0.45); }
@starting-style { .lld-modal[open]::backdrop { background: rgb(28 28 28 / 0); } }
```

For React-conditional modals (`{open && <Modal/>}`), the minimal approach is a
`useDelayedUnmount(open, exitMs)` hook that keeps it mounted with a
`data-state="closing"` attribute for the exit duration. Only reach for
`motion`'s `AnimatePresence` if many components need it.

## §6 Accordion / expandable (no height animation)

```css
.lld-collapse { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--dur-slow) var(--ease-out); }
.lld-collapse[data-open="true"] { grid-template-rows: 1fr; }
.lld-collapse > * { overflow: hidden; }
```

Good for: question bank answers (`qb-answer-slide`), interview history groups,
rubric details, submission history.

## §7 Progress bars & meters (replace width animation)

```css
.lld-meter__fill { transform-origin: left; scale: var(--value, 0) 1; transition: scale var(--dur-hero) var(--ease-out-expo); }
```

Set `style={{ '--value': pct / 100 } as React.CSSProperties}`. Same for
vertical bars with `transform-origin: bottom; scale: 1 var(--value)`.

## §8 Tabs / segmented indicator

One absolutely positioned indicator moved with `translate` + `scale` (computed
from the active tab's `offsetLeft/offsetWidth`) using `--ease-in-out`,
`--dur-base`. Or CSS anchor positioning where supported, falling back to no
animation.

## §9 Route transitions (React Router v7 + View Transitions)

```tsx
<NavLink to={ROUTES.DASHBOARD} viewTransition>…</NavLink>
navigate(ROUTES.INTERVIEWS, { viewTransition: true });
```

```css
/* Only the content area morphs; sidebar/header stay put */
.main-layout__content { view-transition-name: lld-content; }
.sidebar { view-transition-name: lld-sidebar; }
::view-transition-old(lld-content) { animation: lld-out var(--dur-fast) var(--ease-in) both; }
::view-transition-new(lld-content) { animation: lld-in var(--dur-route) var(--ease-out-expo) both; }
::view-transition-group(lld-sidebar) { animation: none; }
@keyframes lld-out { to { opacity: 0; translate: 0 -4px; } }
@keyframes lld-in { from { opacity: 0; translate: 0 8px; } }
```

Rules: apply to sidebar nav, dashboard cards → detail, list → detail. Not on
form submits that redirect with errors, not inside the live interview/coding
session. Unsupported browsers navigate instantly (fine). Use
`useViewTransitionState(to)` + a matching `view-transition-name` for a
card-to-header morph (e.g. persona card → setup header) — max one per flow.

## §10 Number count-up & score ring

```tsx
function useCountUp(target: number, ms = 640) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(target); return; }
    let raf = 0; const start = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - start) / ms); setV(Math.round(target * (1 - Math.pow(1 - p, 4)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}
```

Ring: animate `stroke-dashoffset` from circumference to value with
`--dur-hero` `--ease-out-expo` (ScoreCircle.tsx). Keep the final number in the
DOM for screen readers (`aria-label` with the real value), animate only visuals.

## §11 Loading → content

- Skeleton → content: cross-fade (`opacity` `--dur-base`), no jump: skeleton
  must match final layout size.
- Buttons with async actions: keep width, swap label for spinner with a
  `--dur-fast` fade; `aria-busy="true"`.
- Avoid spinner flash: show loaders only after ~200 ms delay.

## §12 Toasts / inline feedback

Enter: `translate: 0 8px → 0`, opacity, `--dur-base` `--ease-out-expo`.
Exit: opacity + `translate: 0 4px`, `--dur-fast` `--ease-in`. Errors may do one
2-cycle horizontal shake of 4px (150 ms) on the field — never on the whole form.

## §13 Chat / interview transcript messages

New message: opacity + `translate: 0 6px`, `--dur-base`. Typing indicator:
existing `typingBounce` → slow it, reduce amplitude to 3px. Auto-scroll with
`scroll-behavior: smooth` only if the user is already at the bottom.
