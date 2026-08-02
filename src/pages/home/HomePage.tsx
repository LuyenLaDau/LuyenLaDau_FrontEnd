import { Link } from "react-router-dom";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import Logo from "../../assets/LuyenLaDau-Logo.svg";
import {
  FiFileText,
  FiMessageSquare,
  FiCode,
  FiArrowRight,
  FiCheckCircle,
  FiUpload,
  FiCpu,
  FiTarget,
  FiStar,
} from "react-icons/fi";

/**
 * HomePage — Landing page for "Luyện Là Đậu"
 * Showcases: CV Scanner, Mock Interview, Live Coding
 */
export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="home">
      {/* ══════════════════════════════════════
         HERO SECTION
         ══════════════════════════════════════ */}
      <section className="home__hero">
        <div className="home__hero-bg" />
        <div className="home__hero-content">
          <div className="home__hero-badge">
            <FiStar size={14} />
            <span>AI-Powered Interview Platform</span>
          </div>

          <h1 className="home__hero-title">
            Luyện tập.{" "}
            <span className="home__hero-title--accent">Tự tin.</span>
            <br />
            Chinh phục phỏng vấn.
          </h1>

          <p className="home__hero-desc">
            Nền tảng AI toàn diện giúp bạn chuẩn bị mọi vòng tuyển dụng — từ quét CV,
            phỏng vấn mô phỏng đến live coding — tất cả trong một nơi duy nhất.
          </p>

          <div className="home__hero-actions">
            <Link
              to={user ? "/cv-scanner" : "/try-cv"}
              className="home__hero-btn home__hero-btn--primary"
            >
              {user ? "Quét CV ngay" : "Quét CV miễn phí"}
              <FiArrowRight size={18} />
            </Link>
            <Link
              to={user ? ROUTES.DASHBOARD : ROUTES.REGISTER}
              className="home__hero-btn home__hero-btn--outlined"
            >
              {user ? "Về Dashboard" : "Đăng ký tài khoản"}
            </Link>
          </div>

          <div className="home__hero-stats">
            <div className="home__hero-stat">
              <span className="home__hero-stat-value">10K+</span>
              <span className="home__hero-stat-label">Ứng viên</span>
            </div>
            <div className="home__hero-stat-divider" />
            <div className="home__hero-stat">
              <span className="home__hero-stat-value">50K+</span>
              <span className="home__hero-stat-label">Phiên phỏng vấn</span>
            </div>
            <div className="home__hero-stat-divider" />
            <div className="home__hero-stat">
              <span className="home__hero-stat-value">92%</span>
              <span className="home__hero-stat-label">Tỉ lệ đậu</span>
            </div>
          </div>
        </div>

        {/* Hero Visual */}
        <div className="home__hero-visual">
          <div className="home__hero-card">
            <img src={Logo} alt="Luyện Là Đậu" className="home__hero-logo" />
            <div className="home__hero-card-lines">
              <div className="home__hero-card-line home__hero-card-line--long" />
              <div className="home__hero-card-line home__hero-card-line--medium" />
              <div className="home__hero-card-line home__hero-card-line--short" />
            </div>
            <div className="home__hero-card-score">
              <span className="home__hero-card-score-value">85</span>
              <span className="home__hero-card-score-max">/100</span>
            </div>
            <div className="home__hero-card-badge">KHÁ TỐT</div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
         FEATURES SECTION
         ══════════════════════════════════════ */}
      <section className="home__features" id="features">
        <div className="home__section-header">
          <span className="home__section-tag">Core Features</span>
          <h2 className="home__section-title">Ba trụ cột giúp bạn chinh phục</h2>
          <p className="home__section-desc">
            Mỗi tính năng được thiết kế để tối ưu hóa từng giai đoạn chuẩn bị phỏng vấn của bạn.
          </p>
        </div>

        <div className="home__features-grid">
          {/* Feature 1: CV Scanner */}
          <div className="home__feature-card">
            <div className="home__feature-icon home__feature-icon--secondary">
              <FiFileText size={28} />
            </div>
            <h3 className="home__feature-title">CV Scanner</h3>
            <p className="home__feature-desc">
              AI phân tích và chấm điểm CV theo chuẩn ATS. Gợi ý cải thiện từ khóa, cấu trúc và nội dung
              để tăng cơ hội lọt qua vòng sàng lọc tự động.
            </p>
            <ul className="home__feature-list">
              <li><FiCheckCircle size={16} /> Chấm điểm ATS 0–100</li>
              <li><FiCheckCircle size={16} /> Phân tích từ khóa</li>
              <li><FiCheckCircle size={16} /> Gợi ý cải thiện chi tiết</li>
            </ul>
          </div>

          {/* Feature 2: Mock Interview */}
          <div className="home__feature-card home__feature-card--highlight">
            <div className="home__feature-icon home__feature-icon--tertiary">
              <FiMessageSquare size={28} />
            </div>
            <h3 className="home__feature-title">Mock Interview</h3>
            <p className="home__feature-desc">
              Phỏng vấn mô phỏng với AI interviewer đa phong cách — từ behavioral, technical
              đến system design — phản hồi real-time và rubrics chi tiết.
            </p>
            <ul className="home__feature-list">
              <li><FiCheckCircle size={16} /> AI Personas đa phong cách</li>
              <li><FiCheckCircle size={16} /> Phản hồi real-time</li>
              <li><FiCheckCircle size={16} /> Rubrics đánh giá toàn diện</li>
            </ul>
          </div>

          {/* Feature 3: Live Coding */}
          <div className="home__feature-card">
            <div className="home__feature-icon home__feature-icon--primary">
              <FiCode size={28} />
            </div>
            <h3 className="home__feature-title">Live Coding</h3>
            <p className="home__feature-desc">
              Sandbox luyện code trực tiếp với đề bài từ dễ đến khó. Hỗ trợ nhiều ngôn ngữ,
              auto-grading và phân tích hiệu suất thuật toán.
            </p>
            <ul className="home__feature-list">
              <li><FiCheckCircle size={16} /> Multi-language support</li>
              <li><FiCheckCircle size={16} /> Auto-grading & test cases</li>
              <li><FiCheckCircle size={16} /> Phân tích complexity</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
         HOW IT WORKS SECTION
         ══════════════════════════════════════ */}
      <section className="home__how-it-works" id="how-it-works">
        <div className="home__section-header">
          <span className="home__section-tag">How It Works</span>
          <h2 className="home__section-title">Bắt đầu chỉ trong 3 bước</h2>
          <p className="home__section-desc">
            Quy trình đơn giản, hiệu quả — từ upload CV đến sẵn sàng phỏng vấn.
          </p>
        </div>

        <div className="home__steps">
          <div className="home__step">
            <div className="home__step-number">
              <FiUpload size={24} />
            </div>
            <div className="home__step-connector" />
            <h3 className="home__step-title">Upload CV</h3>
            <p className="home__step-desc">
              Tải lên CV của bạn. AI sẽ phân tích và đánh giá toàn diện trong vài giây.
            </p>
          </div>

          <div className="home__step">
            <div className="home__step-number home__step-number--secondary">
              <FiCpu size={24} />
            </div>
            <div className="home__step-connector" />
            <h3 className="home__step-title">AI Phân Tích</h3>
            <p className="home__step-desc">
              Hệ thống tạo lộ trình luyện tập cá nhân hóa dựa trên điểm mạnh và điểm yếu.
            </p>
          </div>

          <div className="home__step">
            <div className="home__step-number home__step-number--tertiary">
              <FiTarget size={24} />
            </div>
            <div className="home__step-connector" />
            <h3 className="home__step-title">Luyện & Chinh Phục</h3>
            <p className="home__step-desc">
              Mock interview, live coding và nhận feedback chi tiết. Luyện cho đến khi sẵn sàng.
            </p>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
         TESTIMONIALS SECTION
         ══════════════════════════════════════ */}
      <section className="home__testimonials" id="testimonials">
        <div className="home__section-header">
          <span className="home__section-tag">Testimonials</span>
          <h2 className="home__section-title">Ứng viên nói gì?</h2>
        </div>

        <div className="home__testimonials-grid">
          <div className="home__testimonial">
            <p className="home__testimonial-text">
              "Nhờ Luyện Là Đậu mà mình đã pass vòng technical interview ở FPT Software.
              Mock interview giống thực tế đến kinh ngạc!"
            </p>
            <div className="home__testimonial-author">
              <div className="home__testimonial-avatar">NM</div>
              <div>
                <span className="home__testimonial-name">Nguyễn Minh</span>
                <span className="home__testimonial-role">Software Engineer @ FPT</span>
              </div>
            </div>
          </div>

          <div className="home__testimonial">
            <p className="home__testimonial-text">
              "CV Scanner giúp mình tăng điểm ATS từ 45 lên 88. Được gọi phỏng vấn nhiều hơn hẳn
              sau khi tối ưu theo gợi ý."
            </p>
            <div className="home__testimonial-author">
              <div className="home__testimonial-avatar">TL</div>
              <div>
                <span className="home__testimonial-name">Trần Linh</span>
                <span className="home__testimonial-role">Frontend Dev @ Tiki</span>
              </div>
            </div>
          </div>

          <div className="home__testimonial">
            <p className="home__testimonial-text">
              "Live Coding sandbox rất giống môi trường phỏng vấn thực. Auto-grading
              giúp mình biết ngay lỗi sai ở đâu."
            </p>
            <div className="home__testimonial-author">
              <div className="home__testimonial-avatar">PH</div>
              <div>
                <span className="home__testimonial-name">Phạm Hùng</span>
                <span className="home__testimonial-role">Backend Dev @ VNG</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
         CTA SECTION
         ══════════════════════════════════════ */}
      <section className="home__cta">
        <div className="home__cta-content">
          <h2 className="home__cta-title">Sẵn sàng chinh phục?</h2>
          <p className="home__cta-desc">
            Tham gia cùng hàng ngàn ứng viên đã thành công. Bắt đầu luyện tập ngay hôm nay.
          </p>
          <div className="home__cta-actions">
            {user ? (
              <Link to={ROUTES.DASHBOARD} className="home__hero-btn home__hero-btn--primary">
                Về Dashboard
                <FiArrowRight size={18} />
              </Link>
            ) : (
              <>
                <Link to={ROUTES.REGISTER} className="home__hero-btn home__hero-btn--primary">
                  Đăng ký miễn phí
                  <FiArrowRight size={18} />
                </Link>
                <Link to={ROUTES.LOGIN} className="home__hero-btn home__hero-btn--outlined">
                  Đã có tài khoản? Đăng nhập
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
