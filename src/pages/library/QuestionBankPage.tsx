import { useState, useEffect, useRef } from "react";
import { Badge } from "../../components";
import Pagination from "../../components/ui/Pagination";
import { questionBankService } from "../../services";
import type { QuestionBankPageResponse, QuestionBankFilters } from "../../types";
import { getApiErrorMessage } from "../../utils/apiError";
import { getQuestionCategoryLabel, getQuestionLevelLabel, getQuestionRoleLabel, getQuestionDomainLabel } from "../../utils/questionBankLabels";
import {
  FiSearch,
  FiCheckCircle,
  FiBookOpen,
  FiTrendingUp,
  FiChevronDown,
  FiChevronUp,
  FiLoader,
} from "react-icons/fi";

/**
 * QuestionBankPage — Library / Question Bank
 * Now connected to the Spring Boot backend API.
 */
export default function QuestionBankPage() {
  // ── Filter state ──
  const [query, setQuery] = useState({ category: "All", level: "All", keyword: "", page: 0, size: 12 });
  const { category: activeCategory, level: activeLevel, keyword: debouncedSearch, page: currentPage } = query;
  const [searchQuery, setSearchQuery] = useState("");

  // ── Data state ──
  const [resultState, setResultState] = useState<{
    key: string; data: QuestionBankPageResponse | null; error: string | null;
  }>({ key: "", data: null, error: null });
  const [filters, setFilters] = useState<QuestionBankFilters>({
    categories: [],
    levels: [],
    domains: [],
  });
  const [filtersError, setFiltersError] = useState<string | null>(null);
  const [filtersRetryKey, setFiltersRetryKey] = useState(0);
  const [retryKey, setRetryKey] = useState(0);
  const pageSize = query.size;
  const results = useRef<HTMLDivElement>(null);
  const requestKey = JSON.stringify([activeCategory, activeLevel, debouncedSearch, currentPage, pageSize, retryKey]);
  const currentResult = resultState.key === requestKey;
  const questions = currentResult ? resultState.data?.content ?? [] : [];
  const totalElements = currentResult ? resultState.data?.totalElements ?? 0 : 0;
  const totalPages = currentResult ? resultState.data?.totalPages ?? 0 : 0;
  const loading = !currentResult || debouncedSearch !== searchQuery.trim();
  const error = currentResult ? resultState.error : null;

  // ── Expanded answer state ──
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // ── Debounce search ──
  useEffect(() => {
    const timer = setTimeout(() => {
      const keyword = searchQuery.trim();
      setQuery((previous) => previous.keyword === keyword ? previous : { ...previous, keyword, page: 0 });
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ── Fetch filter options on mount ──
  useEffect(() => {
    const controller = new AbortController();
    questionBankService.getFilters(controller.signal)
      .then((options) => {
        if (!controller.signal.aborted) {
          setFilters(options);
          setFiltersError(null);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setFiltersError(getApiErrorMessage(err, "Không thể tải bộ lọc câu hỏi."));
      });
    return () => controller.abort();
  }, [filtersRetryKey]);

  // ── Fetch questions ──
  useEffect(() => {
    const controller = new AbortController();
    questionBankService.getQuestions({
        category: activeCategory === "All" ? undefined : activeCategory,
        level: activeLevel === "All" ? undefined : activeLevel,
        keyword: debouncedSearch || undefined,
        page: currentPage,
        size: pageSize,
      }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(0, result.totalPages - 1);
        if (currentPage > lastPage) {
          setQuery((previous) => ({ ...previous, page: lastPage }));
          return;
        }
        setResultState({ key: requestKey, data: result, error: null });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setResultState({ key: requestKey, data: null,
            error: getApiErrorMessage(err, "Không thể tải câu hỏi. Vui lòng thử lại.") });
        }
      });
    return () => controller.abort();
  }, [activeCategory, activeLevel, debouncedSearch, currentPage, pageSize, requestKey]);

  const handleCategoryChange = (cat: string) => {
    setExpandedId(null);
    setQuery((previous) => ({ ...previous, category: cat, page: 0 }));
  };

  const handleLevelChange = (lvl: string) => {
    setExpandedId(null);
    setQuery((previous) => ({ ...previous, level: lvl, page: 0 }));
  };

  const handlePageChange = (page: number) => {
    setExpandedId(null);
    setQuery((previous) => ({ ...previous, page }));
    results.current?.scrollIntoView?.({ block: "start" });
  };

  return (
    <div className="qb">
      {/* ══════════════════════════════════════
         HEADER
         ══════════════════════════════════════ */}
      <div className="qb__header">
        <div>
          <h1 className="qb__title">Ngân hàng câu hỏi</h1>
          <span className="qb__label" style={{ marginTop: "0.25rem", display: "block" }}>
            {totalElements} câu hỏi trong hệ thống
          </span>
        </div>

        {/* Stats mini-cards */}
        <div className="qb__stats">
          <div className="qb__stat-card">
            <FiBookOpen size={18} className="qb__stat-icon" />
            <div>
              <span className="qb__stat-value">{totalElements}</span>
              <span className="qb__stat-name">Tổng số câu hỏi</span>
            </div>
          </div>
          <div className="qb__stat-card">
            <FiTrendingUp size={18} className="qb__stat-icon" />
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
            aria-pressed={activeCategory === "All"}
            className={`qb__cat-tab ${activeCategory === "All" ? "qb__cat-tab--active" : ""}`}
            onClick={() => handleCategoryChange("All")}
          >
            Tất cả
          </button>
          {filters.categories.map((cat) => (
            <button
              key={cat}
              aria-pressed={activeCategory === cat}
              className={`qb__cat-tab ${activeCategory === cat ? "qb__cat-tab--active" : ""}`}
              onClick={() => handleCategoryChange(cat)}
            >
              {getQuestionCategoryLabel(cat)}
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
              aria-label="Tìm câu hỏi"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setExpandedId(null); }}
              className="qb__search-input"
            />
          </div>

          {/* Level filter */}
          <div className="qb__status-tabs">
            <button
              aria-pressed={activeLevel === "All"}
              className={`qb__status-tab ${activeLevel === "All" ? "qb__status-tab--active" : ""}`}
              onClick={() => handleLevelChange("All")}
            >
              Tất cả cấp độ
            </button>
            {filters.levels.map((lvl) => (
              <button
                key={lvl}
                aria-pressed={activeLevel === lvl}
                className={`qb__status-tab ${activeLevel === lvl ? "qb__status-tab--active" : ""}`}
                onClick={() => handleLevelChange(lvl)}
              >
                {getQuestionLevelLabel(lvl)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtersError && (
        <div className="qb__error" role="alert">
          <p>Không thể tải bộ lọc câu hỏi: {filtersError}</p>
          <button onClick={() => setFiltersRetryKey((previous) => previous + 1)}>Tải lại bộ lọc</button>
        </div>
      )}

      {/* ══════════════════════════════════════
         RESULTS COUNT
         ══════════════════════════════════════ */}
      <div className="qb__results-info" ref={results}>
        <span className="qb__label">
          {totalElements} KẾT QUẢ — {getQuestionCategoryLabel(activeCategory).toLocaleUpperCase("vi-VN")}
          {activeLevel !== "All" && ` · ${getQuestionLevelLabel(activeLevel)}`}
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
      ) : error ? (
        <div className="qb__error" role="alert">
          <p>Không thể tải câu hỏi: {error}</p>
          <button onClick={() => setRetryKey((previous) => previous + 1)}>Thử lại</button>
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
                  <Badge variant="secondary" className="qb__category-badge">
                    {getQuestionCategoryLabel(q.category)}
                  </Badge>
                  <span className="qb__card-level">{getQuestionLevelLabel(q.level)}</span>
                </div>

                {/* Domain */}
                {q.domain && (
                  <span className="qb__label" style={{ marginBottom: "0.25rem", display: "block" }}>
                    {getQuestionDomainLabel(q.domain)}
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
                    <span className="qb__label">Vị trí phù hợp</span>
                    <div className="qb__card-roles-list">
                      {q.targetRoles.map((role) => (
                        <span key={role} className="qb__role-tag">
                          {getQuestionRoleLabel(role)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Answer (collapsible) */}
                <div className="qb__card-answer-section">
                  <button
                    className="qb__card-answer-toggle"
                    aria-expanded={expandedId === q.id}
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
                        <FiCheckCircle size={12} /> {getQuestionLevelLabel(q.level)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

        </>
      ) : (
        <div className="qb__empty">
          <FiSearch size={32} />
          <p>Không tìm thấy câu hỏi nào phù hợp.</p>
        </div>
      )}
      {!loading && !error && <Pagination page={currentPage} pageSize={pageSize} totalElements={totalElements} totalPages={totalPages}
        onPageChange={handlePageChange} onPageSizeChange={size => {
          setExpandedId(null); setQuery(previous => ({ ...previous, size, page: 0 })); results.current?.scrollIntoView?.({ block: "start" });
        }} />}
    </div>
  );
}
