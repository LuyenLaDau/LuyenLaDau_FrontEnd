import { Link } from "react-router-dom";
import { ROUTES } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import { RadarChart } from "../../components";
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

const homeRadarData = [
  { subject: "TRÔI CHẢY", value: 85 },
  { subject: "CHUYÊN MÔN", value: 90 },
  { subject: "TỪ VỰNG", value: 75 },
  { subject: "MẠCH LẠC", value: 88 },
  { subject: "GIẢI QUYẾT VẤN ĐỀ", value: 82 },
  { subject: "PHÁT ÂM", value: 80 },
];

/**
 * HomePage — Academic Landing Page for "Luyện Là Đậu"
 * Styled strictly via external CSS classes in index.css
 * Content aligned with single Header & Footer, translated into Vietnamese with technical terms preserved.
 */
export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="home-academic">
      <main className="home-academic__main">
        {/* ══════════════════════════════════════
           1. HERO SECTION
           ══════════════════════════════════════ */}
        <section className="home-academic__hero">
          <div className="home-academic__hero-content">
            <div className="home-academic__badge-group">
              <span className="home-academic__doc-ref">[ MA TRẬN PHÂN TÍCH DOC-001 ]</span>
              <span className="home-academic__ai-coach-tag">
                <FiStar size={12} /> AI INTERVIEW COACH
              </span>
            </div>

            <h1 className="home-academic__hero-title">
              Luyện tập như buổi phỏng vấn đã diễn ra.
            </h1>

            <p className="home-academic__hero-desc">
              Trải nghiệm các bài đánh giá Technical & Behavioral khắc nghiệt với AI. Nhận phản hồi chuyên sâu dòng-qua-dòng theo chuẩn Rubrics doanh nghiệp trước khi bước vào buổi phỏng vấn thực tế.
            </p>

            <div className="home-academic__hero-actions">
              <Link
                to={user ? "/cv-scanner" : "/try-cv"}
                className="btn-gold"
              >
                {user ? "QUÉT CV NGAY" : "START FREE SESSION"}
                <FiArrowRight size={16} />
              </Link>
              <Link
                to={user ? ROUTES.DASHBOARD : ROUTES.REGISTER}
                className="btn-outline-charcoal"
              >
                {user ? "VỀ DASHBOARD" : "TẠO TÀI KHOẢN MIỄN PHÍ"}
              </Link>
            </div>

            {/* Quick Metrics */}
            <div className="home-academic__hero-metrics">
              <div>
                <span className="home-academic__metric-val">10K+</span>
                <span className="home-academic__metric-lbl">Ứng viên thành công</span>
              </div>
              <div>
                <span className="home-academic__metric-val">50K+</span>
                <span className="home-academic__metric-lbl">Phiên phỏng vấn AI</span>
              </div>
              <div>
                <span className="home-academic__metric-val home-academic__metric-val--gold">92%</span>
                <span className="home-academic__metric-lbl">Tỉ lệ đỗ phỏng vấn</span>
              </div>
            </div>
          </div>

          {/* Hero Visual: Annotated CV Exhibit (FIG 1.1) */}
          <div>
            <div className="home-academic__cv-exhibit">
              <div className="home-academic__cv-fig-tag">
                FIG 1.1
              </div>
              <div className="home-academic__cv-content">
                <div className="home-academic__cv-line home-academic__cv-line--header" />
                <div className="home-academic__cv-line" />
                <div className="home-academic__cv-line home-academic__cv-line--short" />
                <div className="home-academic__cv-line relative">
                  {/* Red pen annotation */}
                  <div className="home-academic__cv-annotation-weak">
                    WEAK METRIC (Chỉ số yếu)
                  </div>
                  {/* Connector line */}
                  <svg className="absolute -right-14 top-1 w-14 h-4" preserveAspectRatio="none">
                    <path d="M0,0 L56,16" fill="none" stroke="#D32F2F" strokeWidth="1" />
                  </svg>
                </div>
                <div className="home-academic__cv-line home-academic__cv-line--narrow" />
                <br />
                <div className="home-academic__cv-line" />
                <div className="home-academic__cv-line" />
                <div className="home-academic__cv-line home-academic__cv-line--three-quarters relative">
                  {/* Red pen annotation */}
                  <div className="home-academic__cv-annotation-clarify">
                    CLARIFY STAR (Cần làm rõ)
                  </div>
                </div>
              </div>

              <div className="home-academic__cv-footer">
                <span className="opacity-60">ATS PARSER CHECK</span>
                <span className="text-gold font-bold">SCORE: 85/100</span>
              </div>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════
           2. HOW IT WORKS (OPERATIONAL WORKFLOW)
           ══════════════════════════════════════ */}
        <section className="home-academic__workflow" id="how-it-works">
          <div className="home-academic__workflow-header">
            <div>
              <span className="home-academic__workflow-tag">
                Operational Workflow
              </span>
              <h2 className="home-academic__workflow-title">
                Quy trình luyện tập 4 bước
              </h2>
            </div>
            <span className="font-technical-data text-[12px] opacity-60 hidden md:inline">
              [ STAGES 01 — 04 ]
            </span>
          </div>

          <div className="home-academic__workflow-grid">
            {/* Step 1 */}
            <div className="home-academic__workflow-card">
              <div className="home-academic__workflow-card-top">
                <span className="home-academic__workflow-num">01</span>
                <FiUpload size={20} />
              </div>
              <h3 className="home-academic__workflow-card-title">Upload Dossier</h3>
              <p className="home-academic__workflow-card-desc">
                Tải lên CV hiện tại và mô tả công việc (Job Description) mục tiêu để phân tích dữ liệu đầu vào.
              </p>
            </div>

            {/* Step 2 */}
            <div className="home-academic__workflow-card">
              <div className="home-academic__workflow-card-top">
                <span className="home-academic__workflow-num">02</span>
                <FiFileText size={20} />
              </div>
              <h3 className="home-academic__workflow-card-title">Initial Grading</h3>
              <p className="home-academic__workflow-card-desc">
                Nhận điểm số khách quan chuẩn ATS (0–100) kèm phân tích từ khóa và cấu trúc CV chi tiết.
              </p>
            </div>

            {/* Step 3 */}
            <div className="home-academic__workflow-card">
              <div className="home-academic__workflow-card-top">
                <span className="home-academic__workflow-num">03</span>
                <FiCpu size={20} />
              </div>
              <h3 className="home-academic__workflow-card-title">Mock Interrogation</h3>
              <p className="home-academic__workflow-card-desc">
                Tham gia phỏng vấn mô phỏng tương tác thời gian thực với các AI Evaluator chuyên biệt.
              </p>
            </div>

            {/* Step 4 */}
            <div className="home-academic__workflow-card">
              <div className="home-academic__workflow-card-top">
                <span className="home-academic__workflow-num">04</span>
                <FiTarget size={20} />
              </div>
              <h3 className="home-academic__workflow-card-title">Actionable Roadmap</h3>
              <p className="home-academic__workflow-card-desc">
                Xem lại bản ghi phỏng vấn có chú thích, nhận rubrics chấm điểm và lộ trình cải thiện mục tiêu.
              </p>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════
           3. RADAR CHART SHOWCASE
           ══════════════════════════════════════ */}
        <section className="home-academic__showcase" id="showcase">
          <span className="home-academic__section-fig">
            [ FIG 2.1 — SKILL DIAGNOSTIC ]
          </span>

          <h2 className="home-academic__showcase-title">
            Đánh giá chính xác vị thế của bạn.
          </h2>

          <p className="home-academic__showcase-desc">
            Phân tích toàn diện 6 chiều năng lực phỏng vấn — từ độ lưu khoát, thuật ngữ chuyên môn đến tư duy Problem Solving và cấu trúc diễn đạt.
          </p>

          <div className="home-academic__radar-container">
            <RadarChart
              data={homeRadarData}
              color="#8A6D1F"
              fillOpacity={0.2}
              height={580}
            />
          </div>

          <div className="home-academic__badge-score">
            BĂNG ĐIỂM TỔNG QUAN (OVERALL BAND): <span className="text-gold font-bold">8.5 / 10</span>
          </div>
        </section>

        {/* ══════════════════════════════════════
           4. CORE PILLARS (FEATURES SECTION)
           ══════════════════════════════════════ */}
        <section className="home-academic__pillars" id="features">
          <div className="home-academic__pillars-header">
            <span className="home-academic__pillars-tag">Core Pillars</span>
            <h2 className="home-academic__pillars-title">Ba trụ cột chuẩn bị phỏng vấn</h2>
            <p className="home-academic__pillars-desc">
              Mỗi tính năng được thiết kế chuyên sâu giúp bạn làm chủ từng vòng tuyển dụng.
            </p>
          </div>

          <div className="home-academic__pillars-grid">
            {/* Feature 1: CV Scanner */}
            <div className="home-academic__pillar-card">
              <div>
                <div className="home-academic__pillar-icon">
                  <FiFileText size={24} />
                </div>
                <span className="home-academic__pillar-num">PILLAR 01</span>
                <h3 className="home-academic__pillar-title">CV Scanner</h3>
                <p className="home-academic__pillar-desc">
                  AI phân tích & chấm điểm CV theo thuật toán ATS parsers. Gợi ý từ khóa thiếu hụt và tối ưu bố cục theo tiêu chuẩn doanh nghiệp.
                </p>
              </div>
              <ul className="home-academic__pillar-list">
                <li><FiCheckCircle size={14} className="text-gold" /> Chấm điểm ATS Score 0–100</li>
                <li><FiCheckCircle size={14} className="text-gold" /> Phân tích từ khóa chuyên ngành</li>
                <li><FiCheckCircle size={14} className="text-gold" /> Gợi ý sửa lỗi dòng-qua-dòng</li>
              </ul>
            </div>

            {/* Feature 2: Mock Interview */}
            <div className="home-academic__pillar-card home-academic__pillar-card--highlight">
              <div className="home-academic__popular-badge">PHỔ BIẾN NHẤT</div>
              <div>
                <div className="home-academic__pillar-icon home-academic__pillar-icon--gold">
                  <FiMessageSquare size={24} />
                </div>
                <span className="home-academic__pillar-num home-academic__pillar-num--gold">PILLAR 02</span>
                <h3 className="home-academic__pillar-title">Mock Interview</h3>
                <p className="home-academic__pillar-desc">
                  Phỏng vấn mô phỏng với AI Interviewer đa phong cách — Behavioral, Technical, System Design — nhận phản hồi real-time và Rubrics chi tiết.
                </p>
              </div>
              <ul className="home-academic__pillar-list">
                <li><FiCheckCircle size={14} className="text-gold" /> AI Personas phỏng vấn đa dạng</li>
                <li><FiCheckCircle size={14} className="text-gold" /> Phản hồi Voice & Text real-time</li>
                <li><FiCheckCircle size={14} className="text-gold" /> Rubric chấm điểm năng lực chi tiết</li>
              </ul>
            </div>

            {/* Feature 3: Live Coding */}
            <div className="home-academic__pillar-card">
              <div>
                <div className="home-academic__pillar-icon">
                  <FiCode size={24} />
                </div>
                <span className="home-academic__pillar-num">PILLAR 03</span>
                <h3 className="home-academic__pillar-title">Live Coding</h3>
                <p className="home-academic__pillar-desc">
                  Môi trường lập trình trực tuyến với kho bài tập chuẩn phỏng vấn. Auto-grading, chấm test cases và phân tích độ phức tạp thuật toán.
                </p>
              </div>
              <ul className="home-academic__pillar-list">
                <li><FiCheckCircle size={14} className="text-gold" /> Hỗ trợ đa ngôn ngữ lập trình</li>
                <li><FiCheckCircle size={14} className="text-gold" /> Auto-grading & Test Cases</li>
                <li><FiCheckCircle size={14} className="text-gold" /> Phân tích Time & Space Complexity</li>
              </ul>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════
           5. TESTIMONIALS SECTION
           ══════════════════════════════════════ */}
        <section className="home-academic__testimonials" id="testimonials">
          <div className="home-academic__workflow-header">
            <div>
              <span className="home-academic__workflow-tag">Evaluator Reviews</span>
              <h2 className="home-academic__workflow-title">Ứng viên nói gì về Luyện Là Đậu?</h2>
            </div>
            <span className="font-technical-data text-[12px] opacity-60 hidden md:inline">
              [ VERIFIED CANDIDATES ]
            </span>
          </div>

          <div className="home-academic__testimonials-grid">
            <div className="home-academic__testimonial-card">
              <p className="home-academic__testimonial-text">
                "Nhờ Luyện Là Đậu mà mình đã pass vòng Technical Interview tại FPT Software. AI Mock Interview phản hồi sát thực tế đến kinh ngạc!"
              </p>
              <div className="home-academic__testimonial-author">
                <div className="home-academic__avatar">NM</div>
                <div>
                  <span className="home-academic__author-name">Nguyễn Minh</span>
                  <span className="home-academic__author-role">Software Engineer @ FPT</span>
                </div>
              </div>
            </div>

            <div className="home-academic__testimonial-card">
              <p className="home-academic__testimonial-text">
                "CV Scanner giúp mình tăng điểm ATS từ 45 lên 88. Số lượng lời mời phỏng vấn tăng rõ rệt sau khi tối ưu từ khóa theo gợi ý."
              </p>
              <div className="home-academic__testimonial-author">
                <div className="home-academic__avatar home-academic__avatar--charcoal">TL</div>
                <div>
                  <span className="home-academic__author-name">Trần Linh</span>
                  <span className="home-academic__author-role">Frontend Dev @ Tiki</span>
                </div>
              </div>
            </div>

            <div className="home-academic__testimonial-card">
              <p className="home-academic__testimonial-text">
                "Môi trường Live Coding rất giống với phỏng vấn thực tế tại các tập đoàn công nghệ. Auto-grading giúp mình nhận ra ngay lỗi sai để khắc phục."
              </p>
              <div className="home-academic__testimonial-author">
                <div className="home-academic__avatar">PH</div>
                <div>
                  <span className="home-academic__author-name">Phạm Hùng</span>
                  <span className="home-academic__author-role">Backend Dev @ VNG</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════
           6. CALL TO ACTION (CTA)
           ══════════════════════════════════════ */}
        <section className="home-academic__cta" id="cta">
          <div className="home-academic__cta-box">
            <span className="home-academic__cta-tag">[ SESSION CHECK FINAL ]</span>
            <h2 className="home-academic__cta-title">Sẵn sàng chinh phục phỏng vấn?</h2>
            <p className="home-academic__cta-desc">
              Tham gia cùng hàng ngàn ứng viên đã thành công. Bắt đầu luyện tập miễn phí ngay hôm nay.
            </p>
            <div className="home-academic__cta-actions">
              {user ? (
                <Link to={ROUTES.DASHBOARD} className="btn-gold">
                  VỀ DASHBOARD <FiArrowRight size={16} />
                </Link>
              ) : (
                <>
                  <Link to={ROUTES.REGISTER} className="btn-gold">
                    ĐĂNG KÝ MIỄN PHÍ <FiArrowRight size={16} />
                  </Link>
                  <Link to={ROUTES.LOGIN} className="btn-outline-charcoal">
                    ĐÃ CÓ TÀI KHOẢN? ĐĂNG NHẬP
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
