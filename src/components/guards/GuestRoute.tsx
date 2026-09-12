import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants";

/**
 * GuestRoute — Route guard for guest-only pages (Login, Register).
 *
 * If the user IS already logged in → redirect to /dashboard.
 * Prevents authenticated users from seeing login/register forms.
 */
export default function GuestRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  // Still verifying session — show loading, don't flash redirect
  if (isLoading) {
    return (
      <div className="route-guard-loading">
        <div className="route-guard-loading__spinner" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}
