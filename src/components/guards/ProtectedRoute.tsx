import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants";

/**
 * ProtectedRoute — Route guard for authenticated-only pages.
 *
 * If the user is NOT logged in → redirect to /login.
 * Successful login always opens the dashboard.
 *
 * While the auth state is loading (checking /auth/me), show a loading indicator
 * to prevent flash of login page.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  // Still verifying session — show loading spinner, don't flash login page
  if (isLoading) {
    return (
      <div className="route-guard-loading">
        <div className="route-guard-loading__spinner" />
        <p className="route-guard-loading__text">Đang xác thực...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Keep the attempted URL as context for the authentication pages.
    return <Navigate to={ROUTES.LOGIN} state={{ from: location.pathname + location.search + location.hash }} replace />;
  }

  return <Outlet />;
}
