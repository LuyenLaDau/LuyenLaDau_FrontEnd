import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "../constants";
import { AuthLayout, MainLayout, OnboardingLayout, PublicLayout } from "../layouts";
import { ProtectedRoute, GuestRoute, AdminRoute } from "../components";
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
  AdminUserManagementPage,
  AdminProblemManagementPage,
  AdminQuestionBankManagementPage,
} from "../pages";

const router = createBrowserRouter([
  // ── Public Routes (accessible to everyone) ──
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.HOME, element: <HomePage /> },
      { path: "/try-cv", element: <TrialCVPage /> },
    ],
  },

  // ── Guest-Only Routes (redirect to dashboard if already logged in) ──
  {
    element: <GuestRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.LOGIN, element: <LoginPage /> },
          { path: ROUTES.REGISTER, element: <RegisterPage /> },
        ],
      },
    ],
  },

  // ── Protected Routes (require authentication) ──
  {
    element: <ProtectedRoute />,
    children: [
      // Onboarding (authenticated but no sidebar)
      {
        element: <OnboardingLayout />,
        children: [
          { path: "/cv-upload", element: <CVUploadPage /> },
          { path: "/setup", element: <QuickSetupPage /> },
        ],
      },

      // Fullscreen (authenticated, distraction-free, no sidebar)
      {
        path: "/interviews/session",
        element: <MockInterviewSessionPage />,
      },

      // Main app (authenticated with sidebar)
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

      // Admin routes (require ADMIN role)
      {
        element: <AdminRoute />,
        children: [
          {
            element: <MainLayout />,
            children: [
              { path: ROUTES.ADMIN_USERS, element: <AdminUserManagementPage /> },
              { path: ROUTES.ADMIN_PROBLEMS, element: <AdminProblemManagementPage /> },
              { path: ROUTES.ADMIN_QUESTIONS, element: <AdminQuestionBankManagementPage /> },
            ],
          },
        ],
      },
    ],
  },

  // ── Catch-all ──
  { path: "*", element: <HomePage /> },
]);

export default router;

