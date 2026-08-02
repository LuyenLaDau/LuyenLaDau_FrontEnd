import { Outlet } from "react-router-dom";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";

/**
 * PublicLayout — Layout for public-facing pages (Home, About, etc.)
 * Includes global Header and Footer
 */
export default function PublicLayout() {
  return (
    <div className="public-layout">
      <Header />
      <main className="public-layout__content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
