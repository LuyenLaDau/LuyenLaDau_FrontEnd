import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "../../constants";
import Logo from "../../assets/LuyenLaDau-Logo.svg";

/**
 * Header — Global public navigation bar
 * Used on the HomePage and public-facing pages
 */
export default function Header() {
  const location = useLocation();

  const navLinks = [
    { label: "Features", href: "#features" },
    { label: "How It Works", href: "#how-it-works" },
    { label: "Testimonials", href: "#testimonials" },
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
            to={ROUTES.LOGIN}
            className={`header__btn header__btn--ghost ${location.pathname === ROUTES.LOGIN ? "header__btn--active" : ""}`}
          >
            Sign In
          </Link>
          <Link to={ROUTES.REGISTER} className="header__btn header__btn--primary">
            Get Started
          </Link>
        </div>
      </div>
    </header>
  );
}
