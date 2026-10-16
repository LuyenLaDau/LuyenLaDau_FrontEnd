import { performanceData } from "../../mockdata";
import {
  FiTrendingUp,
  FiClock,
  FiTarget,
  FiZap,
  FiArrowUp,
  FiMinus,
  FiArrowDown,
  FiAward,
} from "react-icons/fi";

/**
 * PerformancePage — Analytics & Progress Tracking
 * Academic transcript style — matches design system
 */
export default function PerformancePage() {
  const { overview, weeklyProgress, skillProgress, recentSessions, insights } =
    performanceData;

  const maxSessions = Math.max(...weeklyProgress.map((w) => w.sessions));

  const statusIcon = (status: string) => {
    if (status === "improved") return <FiArrowUp size={12} className="perf__status-icon--up" />;
    if (status === "declined") return <FiArrowDown size={12} className="perf__status-icon--down" />;
    return <FiMinus size={12} className="perf__status-icon--stable" />;
  };

  return (
    <div className="perf">
      {/* ══════════════════════════════════════
         HEADER
         ══════════════════════════════════════ */}
      <div className="perf__header">
        <div>
          <span className="perf__label">TỔNG QUAN HIỆU SUẤT // CHỈ SỐ RÈN LUYỆN</span>
          <h1 className="perf__title">Phân Tích Hiệu Suất</h1>
          <span className="perf__label" style={{ marginTop: "0.25rem", display: "block" }}>
            Theo dõi tiến trình và hiệu suất luyện tập qua thời gian.
          </span>
        </div>
        <div className="perf__header-badge">
          <FiAward size={18} className="text-secondary" />
          <span className="perf__header-badge-value">+{overview.improvement}%</span>
          <span className="perf__label">Cải thiện</span>
        </div>
      </div>

      {/* ══════════════════════════════════════
         OVERVIEW STATS
         ══════════════════════════════════════ */}
      <div className="perf__stats-grid">
        <div className="perf__stat-card">
          <FiTarget size={20} className="text-secondary" />
          <span className="perf__stat-big">{overview.totalSessions}</span>
          <span className="perf__label">Tổng phiên</span>
        </div>
        <div className="perf__stat-card">
          <FiClock size={20} className="text-tertiary" />
          <span className="perf__stat-big">{overview.totalHours}h</span>
          <span className="perf__label">Tổng giờ</span>
        </div>
        <div className="perf__stat-card">
          <FiTrendingUp size={20} className="text-secondary" />
          <span className="perf__stat-big">{overview.avgScore}/10</span>
          <span className="perf__label">Điểm TB</span>
        </div>
        <div className="perf__stat-card">
          <FiZap size={20} className="text-tertiary" />
          <span className="perf__stat-big">{overview.currentStreak}</span>
          <span className="perf__label">Streak hiện tại</span>
        </div>
      </div>

      {/* ══════════════════════════════════════
         BODY: TWO COLUMNS
         ══════════════════════════════════════ */}
      <div className="perf__body">
        {/* ── LEFT ── */}
        <div className="perf__left">
          {/* Weekly Progress Chart */}
          <section className="perf__section">
            <span className="perf__label">WEEKLY_PROGRESS // SESSIONS &amp; SCORES</span>
            <div className="perf__chart">
              {weeklyProgress.map((w) => (
                <div key={w.week} className="perf__chart-col">
                  <span className="perf__chart-score">{w.avgScore}</span>
                  <div className="perf__chart-bar-wrap">
                    <div
                      className="perf__chart-bar"
                      style={{ height: `${(w.sessions / maxSessions) * 100}%` }}
                    />
                  </div>
                  <span className="perf__chart-week">{w.week}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Sessions */}
          <section className="perf__section">
            <div className="perf__section-header">
              <span className="perf__label">RECENT_SESSIONS // LAST 6</span>
            </div>
            <div className="perf__sessions">
              {recentSessions.map((s) => (
                <div key={s.id} className="perf__session-row">
                  <span className="perf__session-date">{s.date}</span>
                  <span className="perf__session-type">{s.type}</span>
                  <span className="perf__session-persona">{s.persona}</span>
                  <span className="perf__session-duration">{s.duration}</span>
                  <span className="perf__session-score">
                    {s.score}/{s.maxScore}
                  </span>
                  <span className="perf__session-status">
                    {statusIcon(s.status)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* ── RIGHT ── */}
        <div className="perf__right">
          {/* Skill Progress */}
          <section className="perf__section">
            <span className="perf__label">SKILL_PROGRESS // CURRENT vs PREVIOUS</span>
            <div className="perf__skills">
              {skillProgress.map((skill) => {
                const diff = skill.current - skill.previous;
                return (
                  <div key={skill.name} className="perf__skill">
                    <div className="perf__skill-header">
                      <span className="perf__skill-name">{skill.name}</span>
                      <span className={`perf__skill-diff ${diff > 0 ? "perf__skill-diff--up" : ""}`}>
                        {diff > 0 ? "+" : ""}{diff}%
                      </span>
                    </div>
                    <div className="perf__skill-bars">
                      <div className="perf__skill-bar-bg">
                        <div
                          className="perf__skill-bar perf__skill-bar--prev"
                          style={{ width: `${skill.previous}%` }}
                        />
                      </div>
                      <div className="perf__skill-bar-bg">
                        <div
                          className="perf__skill-bar perf__skill-bar--current"
                          style={{ width: `${skill.current}%` }}
                        />
                      </div>
                    </div>
                    <div className="perf__skill-values">
                      <span className="perf__label">Trước: {skill.previous}%</span>
                      <span className="perf__label" style={{ color: "var(--color-secondary)" }}>
                        Hiện tại: {skill.current}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* AI Insights */}
          <section className="perf__section">
            <span className="perf__label">AI_INSIGHTS // RECOMMENDATIONS</span>
            <div className="perf__insights">
              {insights.map((insight, i) => (
                <div key={i} className="perf__insight">
                  <FiZap size={12} className="text-secondary flex-shrink-0" />
                  <span>{insight}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
