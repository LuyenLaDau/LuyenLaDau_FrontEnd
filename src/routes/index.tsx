import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "../constants";
import { AuthLayout, MainLayout, OnboardingLayout, PublicLayout } from "../layouts";
import {
  LoginPage,
  RegisterPage,
  CVUploadPage,
  QuickSetupPage,
  DashboardPage,
  PersonaSelectionPage,
  MockInterviewSetupPage,
  MockInterviewSessionPage,
  MockInterviewEvaluationPage,
  QuestionBankPage,
  HomePage,
  TrialCVPage,
  PerformancePage,
  RubricsPage,
  CVReviewPage,
  LiveCodingListPage,
  LiveCodingSessionPage,
  LiveCodingResultPage,
} from "../pages";

const router = createBrowserRouter([
  // ── Public Routes (Home, etc.) ──
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.HOME, element: <HomePage /> },
      { path: "/try-cv", element: <TrialCVPage /> },
    ],
  },

  // ── Auth Routes (public) ──
  {
    element: <AuthLayout />,
    children: [
      { path: ROUTES.LOGIN, element: <LoginPage /> },
      { path: ROUTES.REGISTER, element: <RegisterPage /> },
    ],
  },

  // ── Onboarding Routes ──
  {
    element: <OnboardingLayout />,
    children: [
      { path: "/cv-upload", element: <CVUploadPage /> },
      { path: "/setup", element: <QuickSetupPage /> },
    ],
  },

  // ── Fullscreen Routes (Distraction-Free, No Sidebar) ──
  {
    path: "/interviews/session",
    element: <MockInterviewSessionPage />,
  },

  // ── Main Routes (protected) ──
  {
    element: <MainLayout />,
    children: [
      { path: ROUTES.DASHBOARD, element: <DashboardPage /> },
      { path: "/interviews", element: <MockInterviewSetupPage /> },
      { path: "/interviews/personas", element: <PersonaSelectionPage /> },
      { path: "/interviews/evaluation", element: <MockInterviewEvaluationPage /> },
      { path: "/library", element: <QuestionBankPage /> },
      { path: ROUTES.RUBRICS, element: <RubricsPage /> },
      { path: ROUTES.RUBRICS_REVIEW, element: <CVReviewPage /> },
      { path: ROUTES.LIVE_CODING, element: <LiveCodingListPage /> },
      { path: ROUTES.LIVE_CODING_SESSION, element: <LiveCodingSessionPage /> },
      { path: ROUTES.LIVE_CODING_RESULT, element: <LiveCodingResultPage /> },
      { path: "/cv-scanner", element: <Navigate to={ROUTES.RUBRICS} replace /> },
      { path: "/performance", element: <PerformancePage /> },
    ],
  },

  // ── Catch-all ──
  { path: "*", element: <HomePage /> },
]);

export default router;
