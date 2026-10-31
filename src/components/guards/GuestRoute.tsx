import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { getAuthReturnPath } from "../../utils/authRedirect";

/**
 * GuestRoute — Route guard for guest-only pages (Login, Register).
 *
 * Authenticated users return to their requested page, or the dashboard.
 * Prevents authenticated users from seeing login/register forms.
 */
export default function GuestRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  // Still verifying session — show loading, don't flash redirect
  if (isLoading) {
    return (
      <div className="route-guard-loading">
        <div className="route-guard-loading__spinner" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getAuthReturnPath(location.state)} replace />;
  }

  return <Outlet />;
}
