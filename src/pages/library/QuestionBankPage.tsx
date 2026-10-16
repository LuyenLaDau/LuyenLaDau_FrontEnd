import { useState, useEffect, useCallback } from "react";
import { Badge } from "../../components";
import { questionBankService } from "../../services";
import type { QuestionBankItem, QuestionBankFilters } from "../../types";
import {
  FiSearch,
  FiCheckCircle,
  FiBookOpen,
  FiTrendingUp,
  FiChevronLeft,
  FiChevronRight,
  FiChevronDown,
  FiChevronUp,
  FiLoader,
} from "react-icons/fi";

const categoryColors: Record<string, string> = {
  "DevOps, Cloud & Security": "#2980B9",
  "Backend & System Design": "#C0392B",
  "Frontend & Mobile": "#C98A2E",
  "Data & AI/ML": "#8E44AD",
  "General Tech": "#1E2422",
  "Behavioral": "#27AE60",
  "System Design": "#E74C3C",
  Technical: "#3498DB",
  SQL: "#1E2422",
};

/**
 * QuestionBankPage — Library / Question Bank
 * Now connected to the Spring Boot backend API.
 */
export default function QuestionBankPage() {
  // ── Filter state ──
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [activeLevel, setActiveLevel] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // ── Data state ──
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [filters, setFilters] = useState<QuestionBankFilters>({
    categories: [],
    levels: [],
    domains: [],
  });
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const pageSize = 12;

  // ── Expanded answer state ──
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // ── Debounce search ──
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ── Fetch filter options on mount ──
  useEffect(() => {
    questionBankService.getFilters().then(setFilters).catch(console.error);
  }, []);

  // ── Fetch questions ──
  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const result = await questionBankService.getQuestions({
        category: activeCategory === "All" ? undefined : activeCategory,
        level: activeLevel === "All" ? undefined : activeLevel,
        keyword: debouncedSearch || undefined,
        page: currentPage,
        size: pageSize,
      });
      setQuestions(result.content);
      setTotalElements(result.totalElements);
      setTotalPages(result.totalPages);
    } catch (err) {
      console.error("Failed to fetch questions:", err);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, activeLevel, debouncedSearch, currentPage]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    setCurrentPage(0);
  };

  const handleLevelChange = (lvl: string) => {
    setActiveLevel(lvl);
    setCurrentPage(0);
  };

  const getCategoryColor = (cat: string) =>
    categoryColors[cat] || "#787776";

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
            {totalElements} câu hỏi trong hệ thống
          </span>
        </div>

        {/* Stats mini-cards */}
        <div className="qb__stats">
          <div className="qb__stat-card">
            <FiBookOpen size={18} className="text-secondary" />
            <div>
              <span className="qb__stat-value">{totalElements}</span>
              <span className="qb__stat-name">Tổng câu hỏi</span>
            </div>
          </div>
          <div className="qb__stat-card">
            <FiTrendingUp size={18} className="text-tertiary" />
            <div>
              <span className="qb__stat-value">{filters.categories.length}</span>
              <span className="qb__stat-name">Danh mục</span>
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
          <button
            className={`qb__cat-tab ${activeCategory === "All" ? "qb__cat-tab--active" : ""}`}
            onClick={() => handleCategoryChange("All")}
          >
            Tất cả
          </button>
          {filters.categories.map((cat) => (
            <button
              key={cat}
              className={`qb__cat-tab ${activeCategory === cat ? "qb__cat-tab--active" : ""}`}
              onClick={() => handleCategoryChange(cat)}
            >
              {cat}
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

          {/* Level filter */}
          <div className="qb__status-tabs">
            <button
              className={`qb__status-tab ${activeLevel === "All" ? "qb__status-tab--active" : ""}`}
              onClick={() => handleLevelChange("All")}
            >
              All Levels
            </button>
            {filters.levels.map((lvl) => (
              <button
                key={lvl}
                className={`qb__status-tab ${activeLevel === lvl ? "qb__status-tab--active" : ""}`}
                onClick={() => handleLevelChange(lvl)}
              >
                {lvl}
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
          {totalElements} KẾT QUẢ — {activeCategory === "All" ? "TẤT CẢ" : activeCategory.toUpperCase()}
          {activeLevel !== "All" && ` · ${activeLevel}`}
        </span>
      </div>

      {/* ══════════════════════════════════════
         QUESTION CARDS
         ══════════════════════════════════════ */}
      {loading ? (
        <div className="qb__empty">
          <FiLoader size={32} className="qb__spinner" />
          <p>Đang tải câu hỏi...</p>
        </div>
      ) : questions.length > 0 ? (
        <>
          <div className="qb__grid">
            {questions.map((q) => (
              <div
                key={q.id}
                className="qb__card"
              >
                {/* Card Header */}
                <div className="qb__card-header">
                  <Badge variant="custom" color={getCategoryColor(q.category)}>
                    {q.category}
                  </Badge>
                  <span className="qb__card-level">{q.level}</span>
                </div>

                {/* Domain */}
                {q.domain && (
                  <span className="qb__label" style={{ marginBottom: "0.25rem", display: "block" }}>
                    {q.domain}
                  </span>
                )}

                {/* Question */}
                <p className="qb__card-title">{q.question}</p>

                {/* Skills */}
                {q.skills && q.skills.length > 0 && (
                  <div className="qb__card-skills">
                    {q.skills.map((skill) => (
                      <span key={skill} className="qb__skill-tag">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                {/* Target Roles */}
                {q.targetRoles && q.targetRoles.length > 0 && (
                  <div className="qb__card-roles">
                    <span className="qb__label">TARGET ROLES</span>
                    <div className="qb__card-roles-list">
                      {q.targetRoles.map((role) => (
                        <span key={role} className="qb__role-tag">
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Answer (collapsible) */}
                <div className="qb__card-answer-section">
                  <button
                    className="qb__card-answer-toggle"
                    onClick={() =>
                      setExpandedId(expandedId === q.id ? null : q.id)
                    }
                  >
                    {expandedId === q.id ? (
                      <>
                        <FiChevronUp size={14} /> Ẩn câu trả lời
                      </>
                    ) : (
                      <>
                        <FiChevronDown size={14} /> Xem câu trả lời
                      </>
                    )}
                  </button>
                  {expandedId === q.id && (
                    <div className="qb__card-answer">
                      <p>{q.answer}</p>
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div className="qb__card-footer">
                  <div className="qb__card-meta">
                    {q.level && (
                      <span className="qb__label">
                        <FiCheckCircle size={12} /> {q.level}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ══════════════════════════════════════
             PAGINATION
             ══════════════════════════════════════ */}
          {totalPages > 1 && (
            <div className="qb__pagination">
              <button
                className="qb__pagination-btn"
                disabled={currentPage === 0}
                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              >
                <FiChevronLeft size={16} />
                Trước
              </button>
              <div className="qb__pagination-pages">
                {Array.from({ length: totalPages }, (_, i) => i)
                  .filter(
                    (i) =>
                      i === 0 ||
                      i === totalPages - 1 ||
                      Math.abs(i - currentPage) <= 2
                  )
                  .reduce<(number | "...")[]>((acc, curr, idx, arr) => {
                    if (idx > 0 && curr - (arr[idx - 1] as number) > 1) {
                      acc.push("...");
                    }
                    acc.push(curr);
                    return acc;
                  }, [])
                  .map((item, idx) =>
                    item === "..." ? (
                      <span key={`ellipsis-${idx}`} className="qb__pagination-ellipsis">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        className={`qb__pagination-page ${
                          currentPage === item ? "qb__pagination-page--active" : ""
                        }`}
                        onClick={() => setCurrentPage(item as number)}
                      >
                        {(item as number) + 1}
                      </button>
                    )
                  )}
              </div>
              <button
                className="qb__pagination-btn"
                disabled={currentPage >= totalPages - 1}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages - 1, p + 1))
                }
              >
                Sau
                <FiChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="qb__empty">
          <FiSearch size={32} />
          <p>Không tìm thấy câu hỏi nào phù hợp.</p>
        </div>
      )}
    </div>
  );
}
