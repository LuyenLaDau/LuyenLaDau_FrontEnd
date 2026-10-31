import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";

/**
 * MainLayout - Layout wrapper for authenticated pages
 * Left sidebar + main content area
 */
export default function MainLayout() {
  const content = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useEffect(() => { content.current?.scrollTo({ top: 0, left: 0 }); }, [pathname]);
  return (
    <div className="main-layout">
      <Sidebar />
      <main className="main-layout__content" ref={content}>
        <Outlet />
      </main>
    </div>
  );
}
