import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";

/**
 * MainLayout - Layout wrapper for authenticated pages
 * Left sidebar + main content area
 */
export default function MainLayout() {
  return (
    <div className="main-layout">
      <Sidebar />
      <main className="main-layout__content">
        <Outlet />
      </main>
    </div>
  );
}
