import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { problemService } from "../../services";
import type { ProblemResponse } from "../../types";

import { FiCode, FiSearch, FiClock, FiCheckCircle, FiPlay } from "react-icons/fi";

export default function LiveCodingListPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("ALL");
  const [problems, setProblems] = useState<ProblemResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const categories = [
    "ALL",
    "Array",
    "String",
    "Math",
    "Dynamic Programming",
  ];
  const difficulties = ["ALL", "EASY", "MEDIUM", "HARD"];

  // Fetch problems from backend
  useEffect(() => {
    const fetchProblems = async () => {
      setIsLoading(true);
      try {
        const params: Record<string, string> = {};
        if (selectedDifficulty !== "ALL") params.difficulty = selectedDifficulty;
        if (selectedCategory !== "ALL") params.category = selectedCategory;
        if (searchTerm) params.search = searchTerm;

        const result = await problemService.listProblems({
          ...params,
          size: 50,
        });
        setProblems(result.content);
      } catch (err) {
        console.error("Failed to fetch problems:", err);
        setProblems([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProblems();
  }, [selectedCategory, selectedDifficulty, searchTerm]);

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
          <span className="live-coding-list__ref">[ REF. SESSION-CODING-001 ]</span>
          <h1 className="live-coding-list__title">Live Coding Sandbox & Challenges</h1>
          <p className="live-coding-list__subtitle">
            Select a technical challenge to initiate a live candidate coding session with real-time AI evaluation and complexity profiling.
          </p>
        </div>
        <div className="live-coding-list__stats">
          <div className="live-coding-list__stat-box">
            <span className="live-coding-list__stat-number">{problems.length}</span>
            <span className="live-coding-list__stat-label">Total Challenges</span>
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
            placeholder="Search by title or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Category Filters */}
        <div className="live-coding-list__filters">
          <span className="live-coding-list__filter-label">TOPIC:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`live-coding-list__filter-btn ${
                selectedCategory === cat ? "live-coding-list__filter-btn--active" : ""
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Difficulty Filters */}
        <div className="live-coding-list__filters">
          <span className="live-coding-list__filter-label">LEVEL:</span>
          {difficulties.map((diff) => (
            <button
              key={diff}
              onClick={() => setSelectedDifficulty(diff)}
              className={`live-coding-list__filter-btn ${
                selectedDifficulty === diff ? "live-coding-list__filter-btn--active" : ""
              }`}
            >
              {diff}
            </button>
          ))}
        </div>
      </div>

      {/* Challenge Grid */}
      <div className="live-coding-list__grid">
        {isLoading ? (
          <div className="live-coding-list__empty">
            <div className="route-guard-loading__spinner" />
            <p>Đang tải bài tập...</p>
          </div>
        ) : problems.length > 0 ? (
          problems.map((problem) => (
            <div key={problem.id} className="live-coding-card">
              <div className="live-coding-card__header">
                <div className="live-coding-card__id-group">
                  <span className="live-coding-card__id">{problem.code}</span>
                  <span
                    className={`live-coding-card__stamp ${getDifficultyBadgeClass(problem.difficulty)}`}
                  >
                    {problem.difficulty}
                  </span>
                </div>
                <span className="live-coding-card__category">{problem.category}</span>
              </div>

              <h2 className="live-coding-card__title">{problem.title}</h2>

              <div className="live-coding-card__meta">
                <div className="live-coding-card__meta-item">
                  <FiClock size={14} />
                  <span>Time: {problem.timeLimitDisplay || `${problem.timeLimitSeconds}s`}</span>
                </div>
                {problem.acceptedRate && (
                  <div className="live-coding-card__meta-item">
                    <FiCheckCircle size={14} />
                    <span>Acceptance: {problem.acceptedRate}</span>
                  </div>
                )}
              </div>

              <div className="live-coding-card__footer">
                <button
                  onClick={() => navigate(`/live-coding/${problem.id}`)}
                  className="live-coding-card__btn-start"
                >
                  <FiPlay size={14} />
                  <span>START CODING</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="live-coding-list__empty">
            <FiCode size={36} />
            <p>No challenges match your search filters.</p>
            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("ALL");
                setSelectedDifficulty("ALL");
              }}
              className="live-coding-list__reset-btn"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
