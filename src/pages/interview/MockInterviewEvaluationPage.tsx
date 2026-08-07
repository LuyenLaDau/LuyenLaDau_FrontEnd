import { useLocation, useNavigate } from "react-router-dom";
import { RadarChart, Badge } from "../../components";
import {
  FiArrowLeft,
  FiRefreshCw,
  FiDownload,
  FiCheckCircle,
  FiAlertCircle,
  FiAward,
  FiTrendingUp,
  FiClock,
  FiMessageSquare,
  FiFileText,
  FiTarget,
} from "react-icons/fi";

export default function MockInterviewEvaluationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const sessionData = location.state || {
    targetRole: "Senior Frontend & System Engineer",
    personaId: "Strict Tech Lead (Minh Triết)",
    duration: "14:04",
    totalAnswers: 2,
  };

  const totalScore = 88;
  const verdictText = "XUẤT SẮC · ĐẠT YÊU CẦU";

  // Radar Chart Competency Data (6 dimensions)
  const radarData = [
    { subject: "Kỹ Thuật (Depth)", value: 90 },
    { subject: "Giao Tiếp (Comms)", value: 85 },
    { subject: "Giải Quyết VĐ", value: 88 },
    { subject: "System Design", value: 92 },
    { subject: "Tự Tin (Stress)", value: 82 },
    { subject: "Văn Hóa (Fit)", value: 90 },
  ];

  const rubrics = [
    {
      name: "Tư Duy Kiến Trúc & System Design",
      score: 19,
      maxScore: 20,
      status: "good",
      feedback:
        "Rất xuất sắc khi phân biệt rõ ràng giữa Yêu cầu Chức năng (Functional) và Phi Chức năng (Non-Functional). Nắm vững đặc thù hệ thống Read-Heavy.",
    },
    {
      name: "Kiến Thức Kỹ Thuật Chuyên Sâu",
      score: 18,
      maxScore: 20,
      status: "good",
      feedback:
        "Hiểu sâu sắc về các khái niệm Latency, Availability, Custom Alias Expiration, và Sharding Database.",
    },
    {
      name: "Khả Năng Diễn Đạt & Giao Tiếp",
      score: 17,
      maxScore: 20,
      status: "warning",
      feedback:
        "Cách trình bày cấu trúc tốt, tuy nhiên ở phần tính toán Capacity Estimation nên giải thích ngắn gọn công thức trước khi đưa ra con số cuối cùng.",
    },
    {
      name: "Xử Lý Tình Huống & Giới Hạn Boundary",
      score: 16,
      maxScore: 20,
      status: "warning",
      feedback:
        "Cần lưu ý bổ sung quy tắc kiểm tra trùng lặp (Hash collision) và độ dài ký tự tối thiểu cho custom URL alias.",
    },
    {
      name: "Tác Động Dữ Liệu & Con Số Định Lượng",
      score: 18,
      maxScore: 20,
      status: "good",
      feedback:
        "Sử dụng thông số Read:Write ratio (10:1) và 100M URLs/tháng linh hoạt để suy ra TPS cần thiết.",
    },
  ];

  const keyStrengths = [
    "Khả năng phân tích yêu cầu bài toán logic, có cấu trúc mạch lạc (STAR/System design template).",
    "Nắm vững nguyên lý High Availability và Caching strategy đối với dịch vụ tỉ lệ đọc cao.",
    "Giữ thái độ tự tin, chuyên nghiệp trong suốt quá trình AI tương tác và đặt câu hỏi phản biện.",
  ];

  const keyImprovements = [
    "Cần bổ sung cách xử lý Hash Collision khi dùng Base62 Encoding cho URL Shortener.",
    "Nên chủ động hỏi người phỏng vấn về SLA/SLO kì vọng trước khi đưa ra kết luận Capacity.",
  ];

  const getVerdictBadgeVariant = (score: number) => {
    if (score >= 80) return "tertiary";
    if (score >= 60) return "secondary";
    return "error";
  };

  return (
    <div className="mie-evaluation">
      {/* ══════════════════════════════════════
         TOP HEADER - ACADEMIC SCORE CIRCLE STAMP
         ══════════════════════════════════════ */}
      <header className="mie-header">
        <div className="mie-header__left">
          <button
            onClick={() => navigate("/interviews")}
            className="mie-header__back-btn"
            title="Quay lại danh sách"
          >
            <FiArrowLeft size={20} />
          </button>
          <div>
            <span className="mie-header__ref">
              [ DOC.REF: MOCK-EVAL-992 // ACADEMIC_TRANSCRIPT ]
            </span>
            <h1 className="mie-header__title">Báo Cáo Đánh Giá Mock Interview</h1>
            <div className="mie-header__meta">
              <span className="mie-header__meta-item">
                <FiFileText size={14} className="mie-header__icon" />
                Vị trí: <strong>{sessionData.targetRole}</strong>
              </span>
              <span>•</span>
              <span>Coach: {sessionData.personaId}</span>
              <span>•</span>
              <span className="mie-header__code">Mã: SD-992-A</span>
            </div>
          </div>
        </div>

        {/* CV Scanner Handwritten Red-Pen Score Stamp */}
        <div className="mie-header__score-box">
          <div className="mie-header__score-number">
            {totalScore}<span className="mie-header__score-max">/100</span>
            <div className="mie-header__red-pen-circle" />
          </div>
          <Badge variant={getVerdictBadgeVariant(totalScore)}>
            {verdictText}
          </Badge>
        </div>
      </header>

      {/* ══════════════════════════════════════
         MAIN EVALUATION CANVAS
         ══════════════════════════════════════ */}
      <div className="mie-body">
        {/* Left Column */}
        <div className="mie-main">
          {/* Quick Metrics Bar */}
          <div className="mie-stats-bar">
            <div className="mie-stat-card">
              <FiClock className="mie-stat-icon" size={22} />
              <div>
                <span className="mie-stat-label">THỜI GIAN THỰC HIỆN</span>
                <span className="mie-stat-value">{sessionData.duration}</span>
              </div>
            </div>
            <div className="mie-stat-card">
              <FiMessageSquare className="mie-stat-icon" size={22} />
              <div>
                <span className="mie-stat-label">CÂU TRẢ LỜI ĐÃ GỬI</span>
                <span className="mie-stat-value">{sessionData.totalAnswers} Lần</span>
              </div>
            </div>
            <div className="mie-stat-card">
              <FiTrendingUp className="mie-stat-icon mie-stat-icon--success" size={22} />
              <div>
                <span className="mie-stat-label">ĐỘ CHÍNH XÁC KỸ THUẬT</span>
                <span className="mie-stat-value mie-stat-value--success">92%</span>
              </div>
            </div>
            <div className="mie-stat-card">
              <FiAward className="mie-stat-icon" size={22} />
              <div>
                <span className="mie-stat-label">XẾP HẠNG TỔNG THỂ</span>
                <span className="mie-stat-value">TOP 5%</span>
              </div>
            </div>
          </div>

          {/* Rubrics Breakdown Card */}
          <div className="mie-rubrics-card">
            <div className="mie-card-header">
              <h3 className="mie-card-title">
                <FiTarget className="mie-card-title-icon" size={20} />
                PHÂN TÍCH TIÊU CHÍ PHỎNG VẤN (RUBRICS)
              </h3>
              <span className="mie-card-sub">
                Chi tiết thang điểm & nhận xét đánh giá từ AI Coach
              </span>
            </div>

            <div className="mie-rubrics-body">
              {rubrics.map((r, idx) => (
                <div key={idx} className="mie-rubric-item">
                  <div className="mie-rubric-header">
                    <h4 className="mie-rubric-name">{r.name}</h4>
                    <span className={`mie-rubric-score mie-rubric-score--${r.status}`}>
                      {r.score}/{r.maxScore}
                    </span>
                  </div>
                  {/* Progress Bar */}
                  <div className="mie-rubric-progress">
                    <div
                      className={`mie-rubric-progress-bar mie-rubric-progress-bar--${r.status}`}
                      style={{ "--width": `${(r.score / r.maxScore) * 100}%` } as React.CSSProperties}
                    />
                  </div>
                  <p className="mie-rubric-feedback">{r.feedback}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Strengths & Red-Pen Notes Grid */}
          <div className="mie-feedback-grid">
            {/* Key Strengths */}
            <div className="mie-feedback-card mie-feedback-card--success">
              <h4 className="mie-feedback-title mie-feedback-title--success">
                <FiCheckCircle size={18} /> ĐIỂM MẠNH NỔI BẬT
              </h4>
              <div className="mie-feedback-list">
                {keyStrengths.map((item, idx) => (
                  <div key={idx} className="mie-feedback-item">
                    <span className="mie-feedback-bullet mie-feedback-bullet--success">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Red-Pen Improvements */}
            <div className="mie-feedback-card mie-feedback-card--warning">
              <h4 className="mie-feedback-title mie-feedback-title--warning">
                <FiAlertCircle size={18} /> ĐIỂM CẦN CẢI THIỆN (REDPEN NOTES)
              </h4>
              <div className="mie-feedback-list">
                {keyImprovements.map((item, idx) => (
                  <div key={idx} className="mie-feedback-item">
                    <span className="mie-feedback-bullet mie-feedback-bullet--warning">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Radar Chart & Metric Rows */}
        <aside className="mie-sidebar">
          <div className="mie-card-header mie-card-header--center">
            <h3 className="mie-card-title">MA TRẬN NĂNG LỰC (RADAR)</h3>
            <span className="mie-card-sub">Biểu đồ spider đánh giá 6 chiều kỹ năng</span>
          </div>

          {/* Recharts Radar Chart Box */}
          <div className="mie-sidebar__chart-box">
            <RadarChart data={radarData} height={280} size="100%" color="#8A6D1F" />
          </div>

          {/* Metrics List (No Overlapping Text!) */}
          <div className="mie-sidebar__metrics-list">
            <span className="mie-sidebar__section-title">
              CHỈ SỐ CHI TIẾT
            </span>
            {radarData.map((item) => (
              <div key={item.subject} className="mie-sidebar__metric-row">
                <span className="mie-sidebar__metric-label">{item.subject}</span>
                <span className="mie-sidebar__metric-value">{item.value}/100</span>
              </div>
            ))}
          </div>

          {/* AI Coach Recommendation Note */}
          <div className="mie-sidebar__coach-box">
            <h4 className="mie-sidebar__coach-title">
              <FiAward size={16} /> KHUYẾN NGHỊ TỪ AI COACH
            </h4>
            <p className="mie-sidebar__coach-text">
              Ứng viên đạt phong độ cực tốt ở tiêu chí <strong>System Design</strong> & <strong>Kỹ thuật chuyên sâu</strong>. Sẵn sàng cho các vòng phỏng vấn thực tế với Tech Lead hoặc Principal Architect.
            </p>
          </div>
        </aside>
      </div>

      {/* ══════════════════════════════════════
         BOTTOM ACTION BAR
         ══════════════════════════════════════ */}
      <div className="mie-bottom-bar">
        <button
          onClick={() => navigate("/dashboard")}
          className="mie-btn mie-btn--ghost"
        >
          <FiArrowLeft size={16} />
          Về Trang Chủ Dashboard
        </button>
        <div className="mie-bottom-bar__actions">
          <button
            onClick={() => navigate("/interviews")}
            className="mie-btn mie-btn--ghost"
          >
            <FiRefreshCw size={14} />
            Thử Phiên Phỏng Vấn Mới
          </button>
          <button
            onClick={() => alert("Đang khởi tạo tệp Báo cáo Đánh giá PDF có chú thích Red-pen...")}
            className="mie-btn mie-btn--gold"
          >
            <FiDownload size={16} />
            Tải Báo Cáo PDF Đánh Giá
          </button>
        </div>
      </div>
    </div>
  );
}

