import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { problemService } from "../../services";
import type { ProblemResponse } from "../../types";
import Pagination from "../../components/ui/Pagination";
import { getApiErrorMessage } from "../../utils/apiError";
import { getCategoryLabel, getDifficultyLabel } from "../../utils/liveCodingLabels";

import { FiCode, FiSearch, FiClock, FiCheckCircle, FiPlay } from "react-icons/fi";

export default function LiveCodingListPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [query, setQuery] = useState({ category: "ALL", difficulty: "ALL", keyword: "", page: 0, size: 12 });
  const { category: selectedCategory, difficulty: selectedDifficulty, keyword, page, size } = query;
  const [retry, setRetry] = useState(0);
  const requestKey = JSON.stringify([selectedCategory, selectedDifficulty, keyword, page, size, retry]);
  const [loaded, setLoaded] = useState<{ key: string; content?: ProblemResponse[]; totalElements?: number; totalPages?: number; error?: string }>();
  const current = loaded?.key === requestKey ? loaded : undefined;
  const problems = current?.content ?? [];
  const totalElements = current?.totalElements ?? 0;
  const totalPages = current?.totalPages ?? 0;
  const isLoading = !current || keyword !== searchTerm.trim();
  const results = useRef<HTMLDivElement>(null);

  const categories = [
    "ALL",
    "Array",
    "String",
    "Math",
    "Dynamic Programming",
  ];
  const difficulties = ["ALL", "EASY", "MEDIUM", "HARD"];

  useEffect(() => {
    const timer = setTimeout(() => {
      const value = searchTerm.trim();
      setQuery(previous => previous.keyword === value ? previous : { ...previous, keyword: value, page: 0 });
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    const controller = new AbortController();
    void problemService.listProblems({
      difficulty: selectedDifficulty === "ALL" ? undefined : selectedDifficulty,
      category: selectedCategory === "ALL" ? undefined : selectedCategory,
      search: keyword || undefined, page, size,
    }, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      const lastPage = Math.max(0, result.totalPages - 1);
      if (page > lastPage) { setQuery(previous => ({ ...previous, page: lastPage })); return; }
      setLoaded({ key: requestKey, ...result });
    }).catch(error => {
      if (!controller.signal.aborted) setLoaded({ key: requestKey, error: getApiErrorMessage(error, "Không thể tải bài tập. Vui lòng thử lại.") });
    });
    return () => controller.abort();
  }, [selectedCategory, selectedDifficulty, keyword, page, size, requestKey]);

  const changePage = (nextPage: number) => {
    setQuery(previous => ({ ...previous, page: nextPage }));
    results.current?.scrollIntoView?.({ block: "start" });
  };

  const getDifficultyBadgeClass = (diff: string) => {
    switch (diff) {
      case "EASY":
        return "live-coding__stamp--easy";
      case "MEDIUM":
        return "live-coding__stamp--medium";
      case "HARD":
        return "live-coding__stamp--hard";
      default:
        return "";
    }
  };

  return (
    <div className="live-coding-list">
      {/* Header */}
      <header className="live-coding-list__header">
        <div>
          <h1 className="live-coding-list__title">Luyện lập trình</h1>
          <p className="live-coding-list__subtitle">
            Chọn bài tập, viết mã, chạy thử và nộp bài để xem kết quả chấm.
          </p>
        </div>
        <div className="live-coding-list__stats">
          <div className="live-coding-list__stat-box">
            <span className="live-coding-list__stat-number">{isLoading || current?.error ? "—" : totalElements}</span>
            <span className="live-coding-list__stat-label">Tổng số bài tập</span>
          </div>
        </div>
      </header>

      {/* Filters Toolbar */}
      <div className="live-coding-list__toolbar">
        {/* Search */}
        <div className="live-coding-list__search-wrapper">
          <FiSearch className="live-coding-list__search-icon" size={18} />
          <input
            type="text"
            className="live-coding-list__search-input"
            placeholder="Tìm theo tên hoặc chủ đề..."
            aria-label="Tìm bài tập"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Category Filters */}
        <div className="live-coding-list__filters">
          <span className="live-coding-list__filter-label">Chủ đề:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              aria-pressed={selectedCategory === cat}
              onClick={() => setQuery(previous => ({ ...previous, category: cat, page: 0 }))}
              className={`live-coding-list__filter-btn ${
                selectedCategory === cat ? "live-coding-list__filter-btn--active" : ""
              }`}
            >
              {getCategoryLabel(cat)}
            </button>
          ))}
        </div>

        {/* Difficulty Filters */}
        <div className="live-coding-list__filters">
          <span className="live-coding-list__filter-label">Độ khó:</span>
          {difficulties.map((diff) => (
            <button
              key={diff}
              aria-pressed={selectedDifficulty === diff}
              onClick={() => setQuery(previous => ({ ...previous, difficulty: diff, page: 0 }))}
              className={`live-coding-list__filter-btn ${
                selectedDifficulty === diff ? "live-coding-list__filter-btn--active" : ""
              }`}
            >
              {getDifficultyLabel(diff)}
            </button>
          ))}
        </div>
      </div>

      {/* Challenge Grid */}
      <div className="live-coding-list__grid" ref={results} aria-busy={isLoading}>
        {isLoading ? (
          <div className="live-coding-list__empty">
            <div className="route-guard-loading__spinner" />
            <p>Đang tải bài tập...</p>
          </div>
        ) : current?.error ? (
          <div className="live-coding-list__empty" role="alert"><p>{current.error}</p>
            <button className="live-coding-list__reset-btn" onClick={() => setRetry(value => value + 1)}>Thử lại</button></div>
        ) : problems.length > 0 ? (
          problems.map((problem) => (
            <div key={problem.id} className="live-coding-card">
              <div className="live-coding-card__header">
                <div className="live-coding-card__id-group">
                  <span className="live-coding-card__id">{problem.code}</span>
                  <span
                    className={`live-coding-card__stamp ${getDifficultyBadgeClass(problem.difficulty)}`}
                  >
                    {getDifficultyLabel(problem.difficulty)}
                  </span>
                </div>
                <span className="live-coding-card__category">{getCategoryLabel(problem.category)}</span>
              </div>

              <h2 className="live-coding-card__title">{problem.title}</h2>

              <div className="live-coding-card__meta">
                <div className="live-coding-card__meta-item">
                  <FiClock size={14} />
                  <span>Thời gian: {problem.timeLimitDisplay || (problem.timeLimitSeconds != null ? `${problem.timeLimitSeconds} giây` : "—")}</span>
                </div>
                {problem.acceptedRate && (
                  <div className="live-coding-card__meta-item">
                    <FiCheckCircle size={14} />
                    <span>Tỷ lệ đạt: {problem.acceptedRate}</span>
                  </div>
                )}
              </div>

              <div className="live-coding-card__footer">
                <button
                  onClick={() => navigate(`/live-coding/${problem.id}`)}
                  className="live-coding-card__btn-start"
                >
                  <FiPlay size={14} />
                  <span>Bắt đầu làm bài</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="live-coding-list__empty">
            <FiCode size={36} />
            <p>Không có bài tập phù hợp với bộ lọc.</p>
            <button
              onClick={() => {
                setSearchTerm("");
                setQuery(previous => ({ ...previous, category: "ALL", difficulty: "ALL", keyword: "", page: 0 }));
              }}
              className="live-coding-list__reset-btn"
            >
              Xóa bộ lọc
            </button>
          </div>
        )}
      </div>
      {!isLoading && !current?.error && <Pagination page={page} pageSize={size} totalElements={totalElements} totalPages={totalPages}
        onPageChange={changePage} onPageSizeChange={nextSize => { setQuery(previous => ({ ...previous, size: nextSize, page: 0 })); results.current?.scrollIntoView?.({ block: "start" }); }} />}
    </div>
  );
}
