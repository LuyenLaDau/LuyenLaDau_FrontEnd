---
name: luyenladau-motion
description: Plan for upgrading animation and transitions in the Luyện Là Đậu frontend (React 19 + Vite + Tailwind v4) using the Impeccable design skill (`/impeccable animate`, `audit`, `polish`, `delight`, `npx impeccable detect`). Use when asked to make the site smoother, add transitions/animations/micro-interactions, page transitions, loading states, or "make the UI feel less plain/static". Covers setup, audit, motion tokens, per-surface passes, route transitions, reduced motion and verification.
---

# Luyện Là Đậu — Motion upgrade with Impeccable

Goal: the UI feels **responsive, crisp and intentional** — not "more animated".
Every animation must explain a state change, a relationship or hierarchy.
Decoration without purpose is animation debt.

This skill is the **plan and the house rules**; Impeccable supplies the design
expertise and the commands. Use them together: run the Impeccable command for a
surface, and pass it the prompt from `references/prompts.md` so it follows this
product's motion language.

## Files

| File | Use |
| --- | --- |
| `references/motion-language.md` | Brand motion language, tokens, easing/duration rules — **read before any change** |
| `references/patterns.md` | Copy-ready CSS/React patterns (press, lift, enter, stagger, modal, accordion, progress, route transitions, count-up) |
| `references/surface-map.md` | Pages/components in priority order with their files and what to animate |
| `references/prompts.md` | Prompts to pair with each `/impeccable …` command |
| `references/product-context.md` | Answers for `/impeccable init` (PRODUCT.md) |
| `references/verification.md` | Done checklist: reduced motion, perf, tests, browser check |
| `scripts/motion_audit.py` | Static scan of motion debt (baseline + after) |

## Current state (as of 2026-12-05)

- Styling: one huge `src/index.css` (~15.5k lines) + `src/styles/interactions.css`
  (shared press/hover/shadow contract, `--interaction-duration: 160ms`) + page CSS.
- Visual identity: editorial / neo-brutalist — charcoal `#1C1C1C`, gold
  `#8A6D1F`, cream `#F7F4EC`, **hard offset shadows** (`5px 5px 0`), Be Vietnam Pro.
- Motion today: ~111 `transition: all`, `fadeInUp` on mount with ad-hoc
  durations (0.4–0.9 s) and plain `ease`/`ease-out`, progress bars animating
  `width`/`height`, no route transitions, no exit animations on modals,
  `prefers-reduced-motion` only in ~15 page files, no animation library.
- `motion_audit.py` baseline (2026-12-05): 112 `transition: all`, 11 layout-property
  transitions, 6 layout-property keyframes, 124 plain `ease`, 265 hard-coded
  durations, 5 bounce, duplicate `@keyframes fadeIn`, 0 view transitions,
  no global reduced-motion guard; `src/index.css` holds ~460 of the findings.
- No `motion`/framer dependency. Prefer CSS + View Transitions; add `motion`
  only if a pattern truly needs it (see motion-language.md → "Libraries").

## Phase 0 — Setup (once)

1. Install Impeccable in the frontend repo (user said they will pull it):
   ```powershell
   npx impeccable install --providers=claude --scope=project
   ```
   Accept the design hook. Reload Claude Code. Check with `/impeccable doctor`.
   If the user installed it another way (plugin / manual copy), just verify
   `/impeccable` lists its commands. Commands are `/impeccable <cmd> <target>`.
2. Run `/impeccable init` and answer with `references/product-context.md`
   (writes `PRODUCT.md`). Optionally `/impeccable document` → `DESIGN.md`.
3. Work on a branch off `dev` (e.g. `feat/motion-pass`). Never mix with
   unrelated uncommitted changes — check `git status` first and tell the user if
   the tree is dirty.

## Phase 1 — Audit and baseline

Run all three and save output to `docs/motion/` (create it):

```powershell
python .claude/skills/luyenladau-motion/scripts/motion_audit.py src --json docs/motion/baseline.json
```

```powershell
npx impeccable detect src/ --json > docs/motion/impeccable-detect-baseline.json
```

Then `/impeccable audit src` and `/impeccable critique` on the 3 key pages
(home, dashboard, interview session). Summarize to the user: the top motion
problems, and the plan order from `surface-map.md`. **Get a go-ahead before
Phase 2** if the user hasn't already approved the whole plan.

## Phase 2 — Foundation (one PR-sized change)

Do this before any per-page work; everything else builds on it.

1. Add motion tokens (`--ease-*`, `--dur-*`) to `src/styles/motion.css`, import
   it in `src/main.tsx` before `interactions.css` (patterns.md §1).
2. Global reduced-motion guard (patterns.md §2).
3. Point `interactions.css` at the tokens (`--interaction-duration` →
   `var(--dur-fast)`, `ease` → `var(--ease-out)`), and make the press feel
   physical: on `:active` the control moves **into** its shadow (patterns.md §3).
4. Replace `transition: all` with explicit properties. Mechanical, file by file;
   don't change visual values while doing it.
5. Normalize `fadeInUp` entrances to tokens; remove 0.7–0.9 s outliers.

Run the frontend tests + build after this phase.

## Phase 3 — Surface passes (priority order)

For each surface in `references/surface-map.md`, in order:

1. `/impeccable animate <files>` + the surface prompt from `prompts.md`.
2. Review the diff against `motion-language.md` rules (tokens only, transform/
   opacity only, exits faster than entrances, reduced-motion path).
3. Verify in the browser (verification.md "per surface"), then move on.

Keep each surface a separate commit. Stop after each P0 surface and show the user.

## Phase 4 — Route and page transitions

Use the View Transitions API through React Router v7 (`viewTransition` on
`<Link>/<NavLink>` and `navigate(to, { viewTransition: true })`) — no new
dependency, progressive (unsupported browsers just navigate). patterns.md §9.
Keep the sidebar static; only the content area cross-fades/slides.

## Phase 5 — Delight (sparingly)

`/impeccable delight` only on moments that earn it: interview finished,
score reveal, all tests passed in live coding, first CV analysed, streak.
At most one celebratory moment per flow. No confetti on every save.

## Phase 6 — Polish and verify

`/impeccable polish` on changed surfaces, re-run the audit script and
`npx impeccable detect src/`, compare against the baseline, then go through
`references/verification.md`. Write `docs/motion/report.md` (before/after
numbers, surfaces done, known gaps). Use the `luyenladau-testing` skill (repo
root `.claude/skills`) for Tier 2 FE checks and a local browser smoke.

## House rules (non-negotiable)

- Animate **`transform`, `opacity`, `filter` (sparingly), `clip-path`, colors**.
  Never animate `width/height/top/left/margin/padding` — use `scale`,
  `grid-template-rows: 0fr→1fr`, or FLIP.
- Durations and easings come from tokens only. No new magic numbers.
- Exit ≈ 70% of entrance duration. Nothing over 500 ms except one authored
  hero/score moment (≤ 800 ms).
- No bounce/elastic overshoot by reflex; no `animate-bounce` for UI. The brand
  is crisp and editorial: motion is short, decisive, slightly heavy.
- Hover never moves neighbours or the pointer target out from under the cursor.
  Hover effects only under `@media (hover: hover) and (pointer: fine)`.
- Every animation has a `prefers-reduced-motion` path: drop spatial movement,
  keep opacity/color/state feedback.
- Don't animate on every render/re-fetch; animate on **state change** only.
  Don't animate Monaco editor internals, video/camera, or the live voice UI
  while audio is streaming (avoid jank during STT).
- No layout shift: entrances must not push content after first paint.
- Don't block interaction: nothing is unclickable while it animates in, and no
  animation delays route content more than ~150 ms total (stagger cap).
- Keep tests green; if a test queries an element that now mounts after an
  animation, fix the component (render immediately, animate with CSS), not the test.
