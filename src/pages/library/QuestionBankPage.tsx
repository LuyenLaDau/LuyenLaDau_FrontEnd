import { useState } from "react";
import { Badge } from "../../components";
import { questions, questionStats } from "../../mockdata";
import type { QuestionCategory, QuestionStatus } from "../../mockdata";
import {
  FiSearch,
  FiCheckCircle,
  FiClock,
  FiAlertTriangle,
  FiBookOpen,
  FiTrendingUp,
} from "react-icons/fi";

const categories: QuestionCategory[] = ["All", "Behavioral", "Technical", "System Design", "SQL"];
const statusFilters: { key: QuestionStatus; label: string; icon: typeof FiClock }[] = [
  { key: "cần ôn", label: "Cần Ôn", icon: FiAlertTriangle },
  { key: "sắp tới", label: "Sắp Tới", icon: FiClock },
  { key: "đã thuộc", label: "Đã Thuộc", icon: FiCheckCircle },
];

const categoryColors: Record<string, string> = {
  Technical: "#2980B9",
  Behavioral: "#C98A2E",
  "System Design": "#C0392B",
  SQL: "#1E2422",
};

/**
 * QuestionBankPage — Library / Question Bank
 * Academic transcript style — matches dashboard design system
 */
export default function QuestionBankPage() {
  const [activeCategory, setActiveCategory] = useState<QuestionCategory>("All");
  const [activeStatus, setActiveStatus] = useState<QuestionStatus>("cần ôn");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredQuestions = questions.filter((q) => {
    const categoryMatch = activeCategory === "All" || q.category === activeCategory;
    const statusMatch = q.status === activeStatus;
    const searchMatch = !searchQuery || q.title.toLowerCase().includes(searchQuery.toLowerCase());
    return categoryMatch && statusMatch && searchMatch;
  });

  const getConfidenceClass = (c?: number) => {
    if (!c) return "low";
    if (c >= 80) return "high";
    if (c >= 50) return "mid";
    return "low";
  };

  return (
    <div className="qb">
      {/* ══════════════════════════════════════
         HEADER
         ══════════════════════════════════════ */}
      <div className="qb__header">
        <div>
          <span className="qb__label">LIB-01 // QUESTION_BANK</span>
          <h1 className="qb__title">Ngân Hàng Câu Hỏi</h1>
          <span className="qb__label" style={{ marginTop: "0.25rem", display: "block" }}>
            {questionStats.totalSaved} đã lưu · {questionStats.needReview} cần ôn ·{" "}
            {questionStats.mastered} đã thuộc
          </span>
        </div>

        {/* Stats mini-cards */}
        <div className="qb__stats">
          <div className="qb__stat-card">
            <FiBookOpen size={18} className="text-secondary" />
            <div>
              <span className="qb__stat-value">{questionStats.totalSaved}</span>
              <span className="qb__stat-name">Tổng câu hỏi</span>
            </div>
          </div>
          <div className="qb__stat-card">
            <FiTrendingUp size={18} className="text-tertiary" />
            <div>
              <span className="qb__stat-value">{questionStats.avgConfidence}%</span>
              <span className="qb__stat-name">Tự tin TB</span>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
         FILTERS
         ══════════════════════════════════════ */}
      <div className="qb__filters">
        {/* Category tabs */}
        <div className="qb__category-tabs">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`qb__cat-tab ${activeCategory === cat ? "qb__cat-tab--active" : ""}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat === "All" ? "Tất cả" : cat}
            </button>
          ))}
        </div>

        <div className="qb__filter-right">
          {/* Search */}
          <div className="qb__search">
            <FiSearch size={14} className="qb__search-icon" />
            <input
              type="text"
              placeholder="Tìm kiếm câu hỏi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="qb__search-input"
            />
          </div>

          {/* Status filter */}
          <div className="qb__status-tabs">
            {statusFilters.map((s) => (
              <button
                key={s.key}
                className={`qb__status-tab ${activeStatus === s.key ? "qb__status-tab--active" : ""}`}
                onClick={() => setActiveStatus(s.key)}
              >
                <s.icon size={12} />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
         RESULTS COUNT
         ══════════════════════════════════════ */}
      <div className="qb__results-info">
        <span className="qb__label">
          {filteredQuestions.length} KẾT QUẢ — {activeCategory === "All" ? "TẤT CẢ" : activeCategory.toUpperCase()}
        </span>
      </div>

      {/* ══════════════════════════════════════
         QUESTION CARDS
         ══════════════════════════════════════ */}
      {filteredQuestions.length > 0 ? (
        <div className="qb__grid">
          {filteredQuestions.map((q) => (
            <div
              key={q.id}
              className={`qb__card ${q.status === "đã thuộc" ? "qb__card--mastered" : ""}`}
            >
              {/* Card Header */}
              <div className="qb__card-header">
                <Badge variant="custom" color={categoryColors[q.category] || "#787776"} >
                  {q.category}
                </Badge>
                <span className="qb__card-level">{q.level}</span>
              </div>

              {/* Title */}
              <p className="qb__card-title">{q.title}</p>

              {/* Transcript snippet */}
              {q.transcriptSnippet && (
                <div className="qb__card-snippet">
                  <span className="qb__label">— Transcript Snippet —</span>
                  <p className="qb__card-snippet-text">{q.transcriptSnippet}</p>
                </div>
              )}

              {/* Confidence bar */}
              {q.confidence !== undefined && (
                <div className="qb__card-confidence">
                  <div className="qb__card-confidence-header">
                    <span className="qb__label">CONFIDENCE</span>
                    <span className={`qb__card-confidence-pct qb__card-confidence-pct--${getConfidenceClass(q.confidence)}`}>
                      {q.confidence}%
                    </span>
                  </div>
                  <div className="qb__progress">
                    <div
                      className={`qb__progress-bar qb__progress-bar--${getConfidenceClass(q.confidence)}`}
                      style={{ width: `${q.confidence}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Card Footer */}
              <div className="qb__card-footer">
                <div className="qb__card-meta">
                  {q.learnedDate && (
                    <span className="qb__label">L: {q.learnedDate}</span>
                  )}
                  {q.dueDate && (
                    <span className={`qb__label ${q.dueDate === "TODAY" ? "qb__card-due--urgent" : ""}`}>
                      DUE: {q.dueDate}
                    </span>
                  )}
                  {q.attempts !== undefined && (
                    <span className="qb__label">×{q.attempts}</span>
                  )}
                </div>

                {q.status === "cần ôn" && (
                  <button className="qb__card-btn">Review Now</button>
                )}
                {q.status === "đã thuộc" && (
                  <div className="qb__card-mastered-badge">
                    <FiCheckCircle size={14} />
                    <span>ĐÃ THUỘC</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="qb__empty">
          <FiSearch size={32} />
          <p>Không tìm thấy câu hỏi nào phù hợp.</p>
        </div>
      )}
    </div>
  );
}
