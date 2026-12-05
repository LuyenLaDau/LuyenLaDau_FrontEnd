# Verification

## Per surface (before moving on)

Local dev server (`npm run dev`, http://localhost:5173) in the built-in browser:

- [ ] Trigger every animated state: load, hover (desktop), press, focus via
      keyboard, open/close, success/error, route in/out.
- [ ] No console errors; no layout shift after first paint (content doesn't jump).
- [ ] Nothing feels slow: open → usable in < ~300 ms; route change content
      visible < ~300 ms.
- [ ] Reduced motion: emulate it (DevTools → Rendering → "Emulate CSS media
      feature prefers-reduced-motion: reduce", or Windows Settings → Accessibility
      → Visual effects → Animation effects off). No spatial movement; state still clear.
- [ ] Mobile viewport (375px): no hover-only affordances required; no
      horizontal overflow from translate/scale.
- [ ] Keyboard: focus ring visible during/after animation; modals trap & restore
      focus; Escape still closes.
- [ ] Screen reader text/values present immediately (count-ups don't hide values).

A short screen recording/GIF of the before/after per P0 surface is welcome for
the user (and for the thesis).

## Performance

- [ ] DevTools Performance: record the interaction — no long "Layout" during
      animations, ~60 fps on a mid laptop with 4× CPU throttle for P0 surfaces.
- [ ] `will-change` only during animation, never globally.
- [ ] Bundle: `npm run build` size before/after (report delta; > 15 kB gzip
      needs justification).

## Automated

From `LuyenLaDau_FrontEnd`:

```powershell
npm test -- --maxWorkers=4
```

```powershell
npm run lint
```

```powershell
npm run build
```

```powershell
python .claude/skills/luyenladau-motion/scripts/motion_audit.py src --json docs/motion/after.json --compare docs/motion/baseline.json
```

```powershell
npx impeccable detect src/
```

Targets after the full plan: `transition: all` = 0; layout-property
animations = 0 (or justified); hard-coded durations only in motion.css; every
CSS file with animations covered by reduced motion (global guard counts);
no new impeccable detect findings vs baseline.

## Report (`docs/motion/report.md`)

Surfaces done, before/after audit numbers, bundle delta, test results, known
gaps, and anything intentionally not animated (and why).
