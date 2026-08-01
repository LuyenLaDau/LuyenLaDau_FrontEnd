import { Outlet } from "react-router-dom";

/**
 * MainLayout - Layout wrapper for authenticated pages
 * Includes header navigation, sidebar, and main content area.
 */
export default function MainLayout() {
  return (
    <div className="main-layout">
      {/* TODO: Add Header component */}
      {/* TODO: Add Sidebar component */}
      <main className="main-layout__content">
        <Outlet />
      </main>
    </div>
  );
}
