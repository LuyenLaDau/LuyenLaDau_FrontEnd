import { Link } from "react-router-dom";
import { Badge } from "../../components";
import { personas, difficultyColors, interviewStats } from "../../mockdata";
import {
  FiArrowRight,
  FiMessageSquare,
  FiTarget,
  FiAward,
  FiZap,
} from "react-icons/fi";

/**
 * PersonaSelectionPage — Select interviewer persona
 * Academic transcript style — matches design system
 */
export default function PersonaSelectionPage() {
  return (
    <div className="iv">
      {/* ══════════════════════════════════════
         HEADER
         ══════════════════════════════════════ */}
      <div className="iv__header">
        <div>
          <span className="iv__label">DOC.REF: IV-SEL-01 // PERSONA_SELECTION</span>
          <h1 className="iv__title">Chọn Người Phỏng Vấn</h1>
          <span className="iv__label" style={{ marginTop: "0.25rem", display: "block" }}>
            Chọn một AI persona để bắt đầu phiên mock interview.
          </span>
        </div>

        <div className="iv__header-stats">
          <div className="iv__header-stat">
            <FiMessageSquare size={16} className="text-secondary" />
            <span className="iv__header-stat-value">{interviewStats.totalSessions}</span>
            <span className="iv__label">Phiên</span>
          </div>
          <div className="iv__header-stat">
            <FiTarget size={16} className="text-tertiary" />
            <span className="iv__header-stat-value">{interviewStats.avgScore}/10</span>
            <span className="iv__label">TB</span>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
         STATUS BAR
         ══════════════════════════════════════ */}
      <div className="iv__status-bar">
        <Badge variant="custom" color="#C98A2E">STATUS: PENDING SELECTION</Badge>
        <span className="iv__label">
          {personas.length} PERSONA KHẢ DỤNG
        </span>
      </div>

      {/* ══════════════════════════════════════
         PERSONA GRID
         ══════════════════════════════════════ */}
      <div className="iv__grid">
        {personas.map((persona) => (
          <div key={persona.id} className="iv__card">
            {/* Difficulty badge */}
            <div className="iv__card-difficulty">
              <Badge variant="custom" color={difficultyColors[persona.difficulty]}>
                {persona.difficulty}
              </Badge>
            </div>

            {/* Avatar + Name */}
            <div className="iv__card-top">
              <div className="iv__card-avatar">
                {persona.avatar.length > 5 ? (
                  <img
                    src={persona.avatar}
                    alt={persona.name}
                    className="iv__card-avatar-img"
                  />
                ) : (
                  <span>{persona.avatar}</span>
                )}
              </div>
              <div className="iv__card-identity">
                <h3 className="iv__card-name">{persona.name}</h3>
                <span className="iv__card-role">{persona.role}</span>
                <span className="iv__label">ID: {persona.id}</span>
              </div>
            </div>

            {/* Tags */}
            <div className="iv__card-tags">
              {persona.tags.map((tag) => (
                <span key={tag} className="iv__card-tag">{tag}</span>
              ))}
            </div>

            {/* Description */}
            <p className="iv__card-desc">{persona.description}</p>

            {/* Focus Areas */}
            <div className="iv__card-focus">
              <span className="iv__label">FOCUS AREAS</span>
              <div className="iv__card-focus-list">
                {persona.focusAreas.map((area) => (
                  <span key={area} className="iv__card-focus-item">
                    <FiZap size={10} />
                    {area}
                  </span>
                ))}
              </div>
            </div>

            {/* Stats + CTA */}
            <div className="iv__card-footer">
              <div className="iv__card-stats">
                <span className="iv__label">{persona.sessionsCompleted} phiên</span>
                <span className="iv__label">·</span>
                <span className="iv__label">
                  <FiAward size={10} /> {persona.avgScore}/10 TB
                </span>
              </div>
              <Link
                to={`/interviews/session?persona=${persona.id}`}
                className="iv__card-cta"
              >
                <span>Select</span>
                <FiArrowRight size={14} />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
