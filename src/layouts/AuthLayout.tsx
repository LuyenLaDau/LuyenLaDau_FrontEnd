import { Outlet } from "react-router-dom";

/**
 * AuthLayout - Layout wrapper for authentication pages (Login, Register, etc.)
 * Centered card on a subtle background with version footer.
 */
export default function AuthLayout() {
  return (
    <div className="auth-layout">
      {/* Subtle background pattern */}
      <div className="auth-layout__bg" />

      <main className="auth-layout__content">
        <Outlet />
      </main>
    </div>
  );
}
