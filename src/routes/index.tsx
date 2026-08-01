import { createBrowserRouter } from "react-router-dom";
import { ROUTES } from "../constants";
import { AuthLayout } from "../layouts";
import { LoginPage } from "../pages";

/**
 * Application Router Configuration
 * Organized by layout groups: Auth, Main (protected), Admin
 */
const router = createBrowserRouter([
  // ── Auth Routes (public) ──
  {
    element: <AuthLayout />,
    children: [
      {
        path: ROUTES.LOGIN,
        element: <LoginPage />,
      },
      // TODO: Register page
      // TODO: Forgot password page
    ],
  },

  // ── Main Routes (protected) ──
  // {
  //   element: <MainLayout />,
  //   children: [
  //     { path: ROUTES.DASHBOARD, element: <DashboardPage /> },
  //   ],
  // },

  // ── Catch-all redirect ──
  {
    path: "*",
    element: <LoginPage />,
  },
]);

export default router;
