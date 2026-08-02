import { createBrowserRouter } from "react-router-dom";
import { ROUTES } from "../constants";
import { AuthLayout, MainLayout, OnboardingLayout, PublicLayout } from "../layouts";
import {
  LoginPage,
  RegisterPage,
  CVUploadPage,
  QuickSetupPage,
  DashboardPage,
  PersonaSelectionPage,
  QuestionBankPage,
  HomePage,
  TrialCVPage,
  CVScannerPage,
  PerformancePage,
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

  // ── Main Routes (protected) ──
  {
    element: <MainLayout />,
    children: [
      { path: ROUTES.DASHBOARD, element: <DashboardPage /> },
      { path: "/interviews", element: <PersonaSelectionPage /> },
      { path: "/library", element: <QuestionBankPage /> },
      { path: "/cv-scanner", element: <CVScannerPage /> },
      { path: "/performance", element: <PerformancePage /> },
    ],
  },

  // ── Catch-all ──
  { path: "*", element: <HomePage /> },
]);

export default router;
