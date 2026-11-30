import { Outlet, useLocation } from "react-router-dom";
import PublicLayout from "./PublicLayout";

/**
 * OnboardingLayout - Layout for CV Upload and Quick Setup pages
 * Clean centered layout with footer
 */
export default function OnboardingLayout() {
  const { pathname } = useLocation();
  if (pathname === "/cv-upload" || pathname === "/setup") return <PublicLayout />;
  return (
    <div className="onboarding-layout">
      <main className="onboarding-layout__content">
        <Outlet />
      </main>

      <footer className="onboarding-layout__footer">
        <span className="font-label text-base uppercase tracking-widest text-neutral-400">
          © 2024 Archive_Collective_Institute
        </span>
        <div className="flex gap-6">
          <a href="#" className="font-label text-base uppercase tracking-widest text-neutral-400 hover:text-secondary transition-colors underline">
            Privacy_Protocol
          </a>
          <a href="#" className="font-label text-base uppercase tracking-widest text-neutral-400 hover:text-secondary transition-colors underline">
            Terms_of_Examination
          </a>
          <a href="#" className="font-label text-base uppercase tracking-widest text-neutral-400 hover:text-secondary transition-colors underline">
            Technical_Support
          </a>
        </div>
      </footer>
    </div>
  );
}
