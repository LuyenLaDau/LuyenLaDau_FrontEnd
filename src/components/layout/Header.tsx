import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import Logo from "../../assets/LuyenLaDau-Logo.svg";

/**
 * Header — Global public navigation bar
 * Supports Academic Warm Cream aesthetic with SVG Logo & brand text
 */
export default function Header() {
  const location = useLocation();
  const { user } = useAuth();
  const isHomePage = location.pathname === ROUTES.HOME;
  const isTrialPage = ["/try-cv", "/cv-upload", "/setup"].includes(location.pathname)
    || location.pathname.startsWith("/try-cv/") || location.pathname === "/try-interview" || location.pathname.startsWith("/try-interview/");

  if (isHomePage || isTrialPage) {
    return (
      <header className="header-academic" aria-label="Điều hướng chính">
        <Link to={ROUTES.HOME} viewTransition className="header-academic__logo-link">
          <img src={Logo} alt="Luyện Là Đậu" className="header-academic__logo-img" />
          <span className="header-academic__logo-text">Luyện Là Đậu</span>
        </Link>
        <nav className="header-academic__nav">
          <a className="header-academic__link" href={isHomePage ? "#how-it-works" : "/#how-it-works"}>
            Quy trình
          </a>
          <a className="header-academic__link" href={isHomePage ? "#showcase" : "/#showcase"}>
            Đánh giá
          </a>
          <a className="header-academic__link" href={isHomePage ? "#features" : "/#features"}>
            Tính năng
          </a>
          <a className="header-academic__link" href={isHomePage ? "#testimonials" : "/#testimonials"}>
            Đánh giá ứng viên
          </a>
        </nav>
        {isTrialPage ? <div className="header-academic__trial-actions">
          <Link to={ROUTES.LOGIN} viewTransition className="header-academic__action-btn">Đăng nhập</Link>
          <Link to={ROUTES.REGISTER} viewTransition className="header-academic__action-btn header-academic__action-btn--gold">Bắt đầu ngay</Link>
        </div> : <div>
          <Link
            to={user ? ROUTES.DASHBOARD : ROUTES.LOGIN}
            viewTransition
            className="header-academic__action-btn"
          >
            {user ? "DASHBOARD" : "ĐĂNG NHẬP"}
          </Link>
        </div>}
      </header>
    );
  }

  const navLinks = [
    { label: "Tính năng", href: "#features" },
    { label: "Quy trình", href: "#how-it-works" },
    { label: "Đánh giá", href: "#testimonials" },
  ];

  return (
    <header className="header">
      <div className="header__inner">
        {/* ── Logo ── */}
        <Link to={ROUTES.HOME} viewTransition className="header__brand">
          <img src={Logo} alt="Luyện Là Đậu" className="header__logo" />
          <div className="header__brand-text">
            <span className="header__brand-name">Luyện Là Đậu</span>
            <span className="header__brand-tag">Practice to Pass</span>
          </div>
        </Link>

        {/* ── Navigation ── */}
        <nav className="header__nav">
          {navLinks.map((link) => (
            <a key={link.href} href={link.href} className="header__nav-link">
              {link.label}
            </a>
          ))}
        </nav>

        {/* ── Actions ── */}
        <div className="header__actions">
          <Link
            to={user ? ROUTES.DASHBOARD : ROUTES.LOGIN}
            viewTransition
            className={`header__btn header__btn--ghost ${location.pathname === ROUTES.LOGIN ? "header__btn--active" : ""}`}
          >
            {user ? "Dashboard" : "Đăng nhập"}
          </Link>
          {!user && (
            <Link to={ROUTES.REGISTER} viewTransition className="header__btn header__btn--primary">
              Bắt đầu ngay
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
