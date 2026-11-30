import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "../constants";
import { AuthLayout, MainLayout, OnboardingLayout, PublicLayout } from "../layouts";
import { ProtectedRoute, GuestRoute, AdminRoute } from "../components";
import RecoveryPage from "../pages/auth/RecoveryPage";
import AccountPage from "../pages/account/AccountPage";
import InterviewHistoryPage from "../pages/interview/InterviewHistoryPage";
import InterviewAttemptPage from "../pages/interview/InterviewAttemptPage";
import AdminOperationsPage from "../pages/admin/AdminOperationsPage";
import AdminAiManagementPage from "../pages/admin/AdminAiManagementPage";
import { AiAccessProvider } from "../hooks/AiAccessProvider";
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
  TrialCvResultPage,
  TrialInterviewRoomPage,
  TrialInterviewResultPage,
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
  { element: <AuthLayout />, children: [
    { path: "/forgot-password", element: <RecoveryPage mode="forgot" /> },
    { path: "/reset-password", element: <RecoveryPage mode="reset" /> },
    { path: "/verify-email", element: <RecoveryPage mode="verify" /> },
  ] },
  // ── Public Routes (accessible to everyone) ──
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.HOME, element: <HomePage /> },
      { path: "/try-cv", element: <TrialCVPage /> },
      { path: "/try-cv/result/:id", element: <TrialCvResultPage /> },
      { path: "/try-interview", element: <CVUploadPage isTrial /> },
      { path: "/try-interview/setup", element: <QuickSetupPage isTrial /> },
      { path: "/try-interview/session/:id", element: <TrialInterviewRoomPage /> },
      { path: "/try-interview/result/:id", element: <TrialInterviewResultPage /> },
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
      // Isolated first-session onboarding; authentication is the current workaround.
      { element: <OnboardingLayout />, children: [
        { path: "/cv-upload", element: <CVUploadPage /> },
        { path: "/setup", element: <QuickSetupPage /> },
      ] },
      // Fullscreen (authenticated, distraction-free, no sidebar)
      {
        path: "/interviews/session",
        element: <AiAccessProvider><MockInterviewSessionPage /></AiAccessProvider>,
      },

      // Main app (authenticated with sidebar)
      {
        element: <MainLayout />,
        children: [
          { path: ROUTES.DASHBOARD, element: <DashboardPage /> },
          { path: ROUTES.PROFILE, element: <AccountPage /> },
          { path: "/interviews", element: <MockInterviewSetupPage /> },
          { path: "/interviews/history", element: <InterviewHistoryPage /> },
          { path: "/interviews/retry", element: <InterviewAttemptPage mode="retry" /> },
          { path: "/interviews/review", element: <InterviewAttemptPage mode="review" /> },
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
              { path: ROUTES.ADMIN, element: <AdminOperationsPage /> },
              { path: ROUTES.ADMIN_AI, element: <AdminAiManagementPage /> },
              { path: ROUTES.ADMIN_AUDIT, element: <AdminOperationsPage section="audit" /> },
              { path: ROUTES.ADMIN_MAIL_JOBS, element: <AdminOperationsPage section="mail" /> },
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

