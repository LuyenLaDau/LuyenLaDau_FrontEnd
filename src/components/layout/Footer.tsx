import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "../../constants";
import Logo from "../../assets/LuyenLaDau-Logo.svg";

/**
 * Footer — Global footer for public-facing pages
 * Supports Academic Warm Cream aesthetic via external CSS classes with Vietnamese labels
 */
export default function Footer() {
  const location = useLocation();
  const currentYear = new Date().getFullYear();
  const isHomePage = location.pathname === ROUTES.HOME;
  const isTrialPage = ["/try-cv", "/cv-upload", "/setup"].includes(location.pathname)
    || location.pathname.startsWith("/try-cv/") || location.pathname === "/try-interview" || location.pathname.startsWith("/try-interview/");

  const footerLinks = {
    product: [
      { label: "CV Scanner (ATS)", href: "#features" },
      { label: "Mock Interview (AI)", href: "#features" },
      { label: "Live Coding Sandbox", href: "#features" },
    ],
    resources: [
      { label: "Quy trình làm việc", href: "#how-it-works" },
      { label: "Đánh giá năng lực", href: "#showcase" },
      { label: "Tài liệu kỹ thuật", href: "#" },
    ],
    legal: [
      { label: "Chính sách bảo mật", href: "#" },
      { label: "Điều khoản dịch vụ", href: "#" },
    ],
  };

  if (isHomePage || isTrialPage) {
    return (
      <footer className="footer-academic">
        <div className="footer-academic__inner">
          <div className="footer-academic__top">
            {/* Brand Column */}
            <div className="footer-academic__brand-col">
              <Link to={ROUTES.HOME} className="footer-academic__brand-link">
                <img src={Logo} alt="Luyện Là Đậu" className="footer-academic__logo-img" />
                <div>
                  <span className="footer-academic__brand-title">
                    Luyện Là Đậu
                  </span>
                  <span className="footer-academic__brand-tag">
                    PRACTICE TO PASS
                  </span>
                </div>
              </Link>
              <p className="footer-academic__brand-desc">
                Nền tảng AI luyện phỏng vấn toàn diện — Quét CV ATS, Mock Interview và Live Coding Sandbox — giúp bạn tự tin chinh phục mọi vòng tuyển dụng.
              </p>
            </div>

            {/* Links Columns */}
            <div className="footer-academic__links-group">
              <div>
                <h4 className="footer-academic__links-title">TÍNH NĂNG</h4>
                <ul className="footer-academic__links-list">
                  {footerLinks.product.map((link) => (
                    <li key={link.label}>
                      <a href={isTrialPage ? `/${link.href}` : link.href} className="footer-academic__link">
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="footer-academic__links-title">TÀI NGUYÊN</h4>
                <ul className="footer-academic__links-list">
                  {footerLinks.resources.map((link) => (
                    <li key={link.label}>
                      <a href={isTrialPage ? `/${link.href}` : link.href} className="footer-academic__link">
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="footer-academic__links-title">PHÁP LÝ</h4>
                <ul className="footer-academic__links-list">
                  {footerLinks.legal.map((link) => (
                    <li key={link.label}>
                      <a href={isTrialPage ? `/${link.href}` : link.href} className="footer-academic__link">
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="footer-academic__bottom">
            <span>© {currentYear} LUYỆN LÀ ĐẬU. ALL RIGHTS RESERVED.</span>
            <span className="font-label-caps">v1.0</span>
          </div>
        </div>
      </footer>
    );
  }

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
