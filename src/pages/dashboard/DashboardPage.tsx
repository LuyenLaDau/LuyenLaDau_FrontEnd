import { Link } from "react-router-dom";
import { RadarChart, Badge } from "../../components";
import { dashboardData } from "../../mockdata";
import Logo from "../../assets/LuyenLaDau-Logo.svg";
import {
  FiArrowRight,
  FiCode,
  FiFileText,
  FiMessageSquare,
} from "react-icons/fi";

/**
 * DashboardPage — Candidate Dashboard (Main Hub)
 * REF: reference design screenshot — academic transcript style
 */
export default function DashboardPage() {
  const { user, activeRoadmap, rubrics, radarData, transcriptLogs, stats } =
    dashboardData;

  return (
    <div className="dashboard">
      {/* ══════════════════════════════════════
         HEADER
         ══════════════════════════════════════ */}
      <div className="dashboard__header">
        <div>
          <span className="dashboard__ref">
            REF NO: {user.refNo}
          </span>
          <h1 className="dashboard__title">Chỉ Số Tiến Độ</h1>
          <span className="dashboard__meta">
            ID: {user.id} &nbsp;&nbsp; DATE: {user.date}
          </span>
        </div>

        {/* Streak Stamp */}
        <div className="dashboard__streak">
          <span className="dashboard__streak-label">STAMPED</span>
          <div className="dashboard__streak-stamp">
            <span className="dashboard__streak-number">{user.daysStreak}</span>
            <span className="dashboard__streak-unit">DAY</span>
            <span className="dashboard__streak-unit">{user.streakLabel}</span>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
         TWO-COLUMN BODY
         ══════════════════════════════════════ */}
      <div className="dashboard__body">
        {/* ── LEFT COLUMN ── */}
        <div className="dashboard__left">
          {/* Active Roadmap */}
          <section className="dashboard__section">
            <div className="dashboard__section-header">
              <span className="dashboard__label">
                {activeRoadmap.figRef} // ACTIVE_ROADMAP
              </span>
              <Badge variant="custom" color="#C98A2E">
                STATUS: {activeRoadmap.status}
              </Badge>
            </div>

            <div className="dashboard__roadmap-card">
              <div className="dashboard__roadmap-icon">
                <img src={Logo} alt="" className="dashboard__roadmap-logo" />
              </div>
              <div className="dashboard__roadmap-info">
                <h3 className="dashboard__roadmap-title">
                  {activeRoadmap.title}
                </h3>
                <p className="dashboard__roadmap-desc">
                  {activeRoadmap.description}
                </p>
                <div className="dashboard__roadmap-actions">
                  <Link to="/interviews" className="dashboard__btn dashboard__btn--primary">
                    Resume Session
                  </Link>
                  <Link to="/performance" className="dashboard__btn dashboard__btn--ghost">
                    View Syllabus
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* Transcript Logs */}
          <section className="dashboard__section">
            <div className="dashboard__section-header">
              <span className="dashboard__label">
                REC-09 // TRANSCRIPT_LOGS
              </span>
              <Link to="/transcript" className="dashboard__link">
                VIEW ALL
              </Link>
            </div>

            <div className="dashboard__transcript-list">
              {transcriptLogs.map((log) => (
                <div key={log.id} className="dashboard__transcript-item">
                  <span className="dashboard__transcript-time">
                    {log.time || log.date}
                  </span>
                  <span className="dashboard__transcript-title">
                    {log.title}
                  </span>
                  <span className="dashboard__transcript-score">
                    {log.score}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Quick Actions */}
          <div className="dashboard__actions">
            <Link to="/interviews" className="dashboard__action-card">
              <FiMessageSquare size={20} />
              <span>Bắt Đầu Phỏng Vấn</span>
              <FiArrowRight size={16} />
            </Link>
            <Link to="/coding" className="dashboard__action-card">
              <FiCode size={20} />
              <span>Mở Coding Sandbox</span>
              <FiArrowRight size={16} />
            </Link>
            <Link to="/cv-scanner" className="dashboard__action-card">
              <FiFileText size={20} />
              <span>Tải Lên CV Mới</span>
              <FiArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="dashboard__right">
          {/* Rubrics Score Card */}
          <div className="dashboard__rubrics">
            <div className="dashboard__rubrics-header">
              <Badge variant="custom" color="#1E2422">SCORE_AIP</Badge>
              <span className="dashboard__label">RUBRIC {rubrics.version}</span>
            </div>

            <div className="dashboard__score-block">
              <span className="dashboard__score-big">{rubrics.score}</span>
              <span className="dashboard__score-max">/{rubrics.maxScore}</span>
              <span className="dashboard__score-ats">ATS: {rubrics.atsScore}%</span>
            </div>

            <div className="dashboard__rubrics-skills">
              <span className="dashboard__label">{rubrics.label}</span>
              <p className="dashboard__rubrics-skills-text">{rubrics.skills}</p>
            </div>

            <button className="dashboard__btn dashboard__btn--ghost" style={{ width: "100%" }}>
              Optimize Resume
            </button>
          </div>

          {/* Radar Chart */}
          <div className="dashboard__radar">
            <span className="dashboard__label">TECHNICAL_RADAR_ANNOTATION</span>
            <div className="dashboard__radar-chart">
              <RadarChart
                labels={radarData.labels}
                values={radarData.values}
                size="100%"
                height={280}
              />
            </div>
            <p className="dashboard__radar-insight">
              <em>
                Candidate shows exceptional logical reasoning but lacks depth in
                high-level system design patterns.
              </em>
            </p>
          </div>

          {/* Stats */}
          <div className="dashboard__stats">
            <div className="dashboard__stat-row">
              <span className="dashboard__label">AVG_LATENCY:</span>
              <span className="dashboard__stat-value">{stats.avgLatency}</span>
            </div>
            <div className="dashboard__stat-row">
              <span className="dashboard__label">TOTAL_HOURS:</span>
              <span className="dashboard__stat-value">{stats.totalHours}</span>
            </div>
            <div className="dashboard__stat-row">
              <span className="dashboard__label">LAST_LOGIN:</span>
              <span className="dashboard__stat-value">{stats.lastLogin}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
