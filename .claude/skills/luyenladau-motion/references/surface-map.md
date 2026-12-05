# Surface map (priority order)

P0 = first impression / every-session paths. Do them in this order; one commit
per row. Paths relative to `src/`.

| # | Pri | Surface | Files | Motion goals |
| --- | --- | --- | --- | --- |
| 1 | P0 | Foundation | `styles/motion.css` (new), `styles/interactions.css`, `main.tsx`, `index.css` | Tokens, reduced motion, press/lift, kill `transition: all`, normalize `fadeInUp` |
| 2 | P0 | App shell & navigation | `layouts/MainLayout.tsx`, `components/layout/Sidebar.tsx`, `Header.tsx`, `routes/index.tsx` | Route view transitions on content, active-nav indicator slide, sidebar hover |
| 3 | P0 | Landing | `pages/home/HomePage.tsx` + home CSS | Hero heading/CTA authored entrance (≤ 640 ms), staggered workflow/pillar cards, scroll-reveal for sections (IntersectionObserver or `animation-timeline: view()` with fallback) |
| 4 | P0 | Auth | `pages/auth/LoginPage.tsx`, `RegisterPage.tsx`, `VerifyEmailPage.tsx`, `layouts/AuthLayout.tsx` | Card enter, field focus/error feedback, submit button loading state, Login↔Register view transition |
| 5 | P0 | Dashboard | `pages/dashboard/DashboardPage.tsx` | Staggered metrics, count-up numbers, radar chart draw-in, action cards lift |
| 6 | P0 | Interview flow | `pages/interview/PersonaSelectionPage.tsx`, `MockInterviewSetupPage.tsx`, `MockInterviewSessionPage.tsx`, `LiveVoiceSession.tsx` | Persona card select (shared-element to setup), setup step transitions, transcript message enter, calm session UI, typing indicator |
| 7 | P0 | Results / evaluation | `pages/interview/MockInterviewEvaluationPage.tsx`, `components/ui/ScoreCircle.tsx`, `RadarChart.tsx`, `components/trial/TrialInterviewReport.tsx` | **The** delight moment: score ring + count-up, criteria stagger, feedback cards reveal |
| 8 | P1 | Modals | `components/proctor/*Modal.tsx`, `components/trial/TrialUpgradeModal.tsx`, `pages/admin/*Modal.tsx` | Shared enter/exit + backdrop (patterns §5), focus stays correct |
| 9 | P1 | CV flows | `pages/onboarding/CVUploadPage.tsx`, `pages/cv/CVScannerPage.tsx`, `pages/rubrics/*`, `pages/home/TrialCV*.tsx` | Dropzone drag-over state, upload progress (scale meter), analysis loading → results reveal, annotation highlights drawing in |
| 10 | P1 | Live coding | `pages/live-coding/*` | Test-case results stagger, verdict badge pop (scale 0.96→1, no bounce), submission history accordion. **Don't touch Monaco.** |
| 11 | P1 | Question bank | `pages/library/*` | Filter change cross-fade, answer reveal accordion, save toggle feedback |
| 12 | P1 | Performance | `pages/performance/PerformancePage.tsx` | Chart draw-in on first view, bar meters via scale |
| 13 | P2 | Onboarding & setup | `pages/onboarding/QuickSetupPage.tsx`, `TrialPersonaPicker.tsx`, `TrialCameraCheck.tsx`, `layouts/OnboardingLayout.tsx` | Step-to-step slide, progress indicator |
| 14 | P2 | Account | `pages/account/AccountPage.tsx` | Section save feedback |
| 15 | P2 | Admin | `pages/admin/*` | Only consistency (tokens, modals, tables row hover). No flourish. |
| 16 | P2 | UI primitives | `components/ui/Button.tsx`, `Skeleton.tsx`, `Pagination.tsx`, `Badge.tsx`, `Input.tsx` | Align with tokens; Skeleton shimmer via transform not background-position if costly |

## Don't animate

- Monaco editor and its panes' resize.
- Camera/proctor video, live audio waveform beyond its existing indicator.
- Anything during an active STT/voice turn except the speaking indicator.
- Admin tables on refetch.
