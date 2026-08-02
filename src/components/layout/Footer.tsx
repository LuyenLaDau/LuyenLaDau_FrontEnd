import { Link } from "react-router-dom";
import { ROUTES } from "../../constants";
import Logo from "../../assets/LuyenLaDau-Logo.svg";

/**
 * Footer — Global footer for public-facing pages
 * Clean, minimal footer matching the design system style
 */
export default function Footer() {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    product: [
      { label: "CV Scanner", href: "#features" },
      { label: "Mock Interview", href: "#features" },
      { label: "Live Coding", href: "#features" },
      { label: "Pricing", href: "#" },
    ],
    resources: [
      { label: "Documentation", href: "#" },
      { label: "Blog", href: "#" },
      { label: "FAQ", href: "#" },
      { label: "Community", href: "#" },
    ],
    legal: [
      { label: "Privacy Policy", href: "#" },
      { label: "Terms of Service", href: "#" },
      { label: "Cookie Policy", href: "#" },
    ],
  };

  return (
    <footer className="footer">
      <div className="footer__inner">
        {/* ── Top Section ── */}
        <div className="footer__top">
          {/* Brand Column */}
          <div className="footer__brand-col">
            <Link to={ROUTES.HOME} className="footer__brand">
              <img src={Logo} alt="Luyện Là Đậu" className="footer__logo" />
              <div>
                <span className="footer__brand-name">Luyện Là Đậu</span>
                <span className="footer__brand-tag">Practice to Pass</span>
              </div>
            </Link>
            <p className="footer__desc">
              Nền tảng AI luyện phỏng vấn toàn diện — Quét CV, Mock Interview và Live Coding — giúp bạn tự tin chinh phục mọi vòng tuyển dụng.
            </p>
          </div>

          {/* Link Columns */}
          <div className="footer__links-group">
            <div className="footer__links-col">
              <h4 className="footer__links-title">Product</h4>
              {footerLinks.product.map((link) => (
                <a key={link.label} href={link.href} className="footer__link">
                  {link.label}
                </a>
              ))}
            </div>
            <div className="footer__links-col">
              <h4 className="footer__links-title">Resources</h4>
              {footerLinks.resources.map((link) => (
                <a key={link.label} href={link.href} className="footer__link">
                  {link.label}
                </a>
              ))}
            </div>
            <div className="footer__links-col">
              <h4 className="footer__links-title">Legal</h4>
              {footerLinks.legal.map((link) => (
                <a key={link.label} href={link.href} className="footer__link">
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <div className="footer__bottom">
          <span className="footer__copyright">
            © {currentYear} Luyện Là Đậu. All rights reserved.
          </span>
          <span className="footer__version">v1.0</span>
        </div>
      </div>
    </footer>
  );
}
