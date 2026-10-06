import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants";

/**
 * AdminRoute — Route guard for admin-only pages.
 *
 * If user is not an ADMIN → redirect to dashboard.
 * Must be used INSIDE a ProtectedRoute (i.e., user is already authenticated).
 */
export default function AdminRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="route-guard-loading">
        <div className="route-guard-loading__spinner" />
        <p className="route-guard-loading__text">Đang xác thực...</p>
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}
