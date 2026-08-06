import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LIVE_CODING_CHALLENGES, type CodingChallenge } from "../../mockdata/liveCodingData";
import { ROUTES } from "../../constants";
import { FiCode, FiSearch, FiClock, FiCheckCircle, FiPlay, FiAward, FiCpu } from "react-icons/fi";

export default function LiveCodingListPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("ALL");

  const categories = ["ALL", "Hash Maps & Arrays", "Strings & Sorting", "Design & Data Structures", "Trees & Heap / Priority Queue"];
  const difficulties = ["ALL", "EASY", "MEDIUM", "HARD"];

  const filteredChallenges = LIVE_CODING_CHALLENGES.filter((challenge) => {
    const matchesSearch =
      challenge.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      challenge.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      challenge.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "ALL" || challenge.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === "ALL" || challenge.difficulty === selectedDifficulty;

    return matchesSearch && matchesCategory && matchesDifficulty;
  });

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
            <span className="live-coding-list__stat-number">{LIVE_CODING_CHALLENGES.length}</span>
            <span className="live-coding-list__stat-label">Total Challenges</span>
          </div>
          <div className="live-coding-list__stat-box">
            <span className="live-coding-list__stat-number">4</span>
            <span className="live-coding-list__stat-label">Topic Domains</span>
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
            placeholder="Search by title, ID (#001), or category..."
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
        {filteredChallenges.length > 0 ? (
          filteredChallenges.map((challenge) => (
            <div key={challenge.id} className="live-coding-card">
              <div className="live-coding-card__header">
                <div className="live-coding-card__id-group">
                  <span className="live-coding-card__id">{challenge.code}</span>
                  <span className={`live-coding-card__stamp ${getDifficultyBadgeClass(challenge.difficulty)}`}>
                    {challenge.difficulty}
                  </span>
                </div>
                <span className="live-coding-card__category">{challenge.category}</span>
              </div>

              <h2 className="live-coding-card__title">{challenge.title}</h2>
              <p className="live-coding-card__desc">
                {challenge.description.split("\n")[0]}
              </p>

              <div className="live-coding-card__meta">
                <div className="live-coding-card__meta-item">
                  <FiClock size={14} />
                  <span>Time: {challenge.timeLimit}</span>
                </div>
                <div className="live-coding-card__meta-item">
                  <FiCheckCircle size={14} />
                  <span>Acceptance: {challenge.acceptedRate}</span>
                </div>
                <div className="live-coding-card__meta-item">
                  <FiCpu size={14} />
                  <span>Complexity: {challenge.complexity.time}</span>
                </div>
              </div>

              <div className="live-coding-card__footer">
                <button
                  onClick={() => navigate(`/live-coding/${challenge.id}`)}
                  className="live-coding-card__btn-start"
                >
                  <FiPlay size={14} />
                  <span>START CODING SESSION</span>
                </button>
                <button
                  onClick={() => navigate(`/live-coding/${challenge.id}/result`)}
                  className="live-coding-card__btn-eval"
                  title="View sample evaluation report"
                >
                  <FiAward size={14} />
                  <span>VIEW RATING</span>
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
