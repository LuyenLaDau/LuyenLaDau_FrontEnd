# Prompts to pair with Impeccable commands

Always prepend the **shared preamble**, then the surface prompt. Commands are
`/impeccable <cmd> <target>` (unless the user pinned shortcuts).

## Shared preamble

> Follow `.claude/skills/luyenladau-motion/references/motion-language.md` and
> use the tokens in `src/styles/motion.css` only (no new durations/easings).
> Brand: editorial neo-brutalist — cream paper, charcoal ink, gold accent, hard
> offset shadows. Motion is crisp, short, physical (press into the shadow, lift
> away from it), never floaty, glowing or bouncy. Animate transform/opacity/
> color/clip-path only. Every animation needs a prefers-reduced-motion path.
> Keep existing class names, behaviour, copy and tests. Explain for each
> animation what state change it communicates. No new dependencies unless you
> justify it against the "Libraries" section.

## Audit

`/impeccable audit src` + :
> Focus the report on motion: transitions on layout properties, `transition: all`,
> inconsistent durations/easings, missing exit animations, missing reduced-motion,
> abrupt state changes (content popping in, modals appearing with no transition,
> route changes with no continuity), and jank risks. Rank P0–P3 and map each to
> a row in references/surface-map.md.

`/impeccable critique` on HomePage / DashboardPage / MockInterviewSessionPage + :
> Critique how the interface *feels in motion*: what feels static, abrupt or
> cheap, and where motion would improve comprehension. Don't propose visual
> redesigns.

## Foundation

`/impeccable animate src/styles` + :
> Create src/styles/motion.css from patterns.md §1–§2, wire it in main.tsx, refactor
> interactions.css to use tokens and the physical press/lift (§3). Then replace
> every `transition: all` in src/index.css and page CSS with explicit properties
> without changing values. Report the before/after count.

## App shell / routes

`/impeccable animate src/layouts/MainLayout.tsx src/components/layout` + :
> Add route transitions with React Router v7 `viewTransition` on sidebar NavLinks
> and programmatic navigations between main pages (patterns §9). Only the content
> area transitions; sidebar stays. Add a sliding active indicator in the sidebar.

## Landing

`/impeccable animate src/pages/home/HomePage.tsx` + :
> One authored hero entrance (heading, sub, CTA in sequence, total ≤ 640 ms),
> sections reveal once on scroll with 8px rise + fade, cards stagger (cap 6).
> Keep LCP text visible immediately (animate translate, start opacity ≥ 0 only on
> non-LCP elements). Then `/impeccable delight` only if something earns it.

## Dashboard

`/impeccable animate src/pages/dashboard` + :
> Metrics stagger in on first load, numbers count up (patterns §10), radar chart
> draws in, action cards use lift/press. No animation on refetch.

## Interview

`/impeccable animate src/pages/interview/PersonaSelectionPage.tsx src/pages/interview/MockInterviewSetupPage.tsx` + :
> Persona selection feedback (selected state with gold fill sweeping in), shared
> element from the chosen persona card to the setup header via view transitions.

`/impeccable animate src/pages/interview/MockInterviewSessionPage.tsx src/pages/interview/LiveVoiceSession.tsx` + :
> Session must stay calm: messages enter with a small rise/fade, typing indicator
> gentle, nothing moves near the answer input. Don't change audio/WS logic.

## Results (delight moment)

`/impeccable delight src/pages/interview/MockInterviewEvaluationPage.tsx src/components/ui/ScoreCircle.tsx` + :
> Sequence: score ring draws + number counts up (640 ms) → criteria rows stagger →
> feedback cards fade up. Total under ~1.2 s, skippable (content readable
> immediately with reduced motion). Real values always in the DOM for a11y/tests.

## Modals

`/impeccable animate src/components/proctor src/components/trial src/pages/admin` + :
> Unify all modals on patterns §5 (enter scale .97→1 + fade, backdrop fade, exit
> faster). Keep focus management and Escape handling working.

## Live coding

`/impeccable animate src/pages/live-coding` + :
> Test results stagger in after a run, verdict badge settles (scale .96→1, no
> overshoot), submission history uses grid-rows accordion. Never touch Monaco.

## Finish

`/impeccable polish <changed files>` + :
> Final consistency pass on motion only: tokens everywhere, exits faster than
> entrances, hover only under (hover:hover), reduced-motion verified, no layout
> shift, no `transition: all` left.

`/impeccable optimize <changed files>` + :
> Check animation performance: no layout-triggering properties, no long
> `will-change`, no animation on large blurred layers, rAF loops cleaned up.
