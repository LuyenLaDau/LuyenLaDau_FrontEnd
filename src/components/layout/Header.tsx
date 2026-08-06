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

  if (isHomePage) {
    return (
      <header className="header-academic">
        <Link to={ROUTES.HOME} className="header-academic__logo-link">
          <img src={Logo} alt="Luyện Là Đậu" className="header-academic__logo-img" />
          <span className="header-academic__logo-text">Luyện Là Đậu</span>
        </Link>
        <nav className="header-academic__nav">
          <a className="header-academic__link" href="#how-it-works">
            Quy trình
          </a>
          <a className="header-academic__link" href="#showcase">
            Đánh giá
          </a>
          <a className="header-academic__link" href="#features">
            Tính năng
          </a>
          <a className="header-academic__link" href="#testimonials">
            Đánh giá ứng viên
          </a>
        </nav>
        <div>
          <Link
            to={user ? ROUTES.DASHBOARD : ROUTES.LOGIN}
            className="header-academic__action-btn"
          >
            {user ? "DASHBOARD" : "ĐĂNG NHẬP"}
          </Link>
        </div>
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
        <Link to={ROUTES.HOME} className="header__brand">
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
            className={`header__btn header__btn--ghost ${location.pathname === ROUTES.LOGIN ? "header__btn--active" : ""}`}
          >
            {user ? "Dashboard" : "Đăng nhập"}
          </Link>
          {!user && (
            <Link to={ROUTES.REGISTER} className="header__btn header__btn--primary">
              Bắt đầu ngay
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
