import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Badge } from "../../components";
import type { PersonaResponse } from "../../types";
import { DIFFICULTY_COLORS } from "../../config/difficultyColors";
import { interviewService } from "../../services";
import { getPersonaAvatar } from "../../utils";
import {
  FiArrowRight,
  FiMessageSquare,
  FiTarget,
  FiZap,
} from "react-icons/fi";

/**
 * PersonaSelectionPage — Select interviewer persona.
 * All persona data is served from the DB via /interviews/personas.
 * No static mock data or field merging.
 */
export default function PersonaSelectionPage() {
  const [personaList, setPersonaList] = useState<PersonaResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;

    async function loadPersonas() {
      try {
        const data = await interviewService.getPersonas();
        if (data && data.length > 0) {
          setPersonaList(data);
        }
      } catch (err) {
        console.warn("Could not fetch personas from backend API", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadPersonas();
  }, []);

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
            <span className="iv__header-stat-value">{personaList.length}</span>
            <span className="iv__label">Persona</span>
          </div>
          <div className="iv__header-stat">
            <FiTarget size={16} className="text-tertiary" />
            <span className="iv__header-stat-value">—</span>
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
          {isLoading ? "ĐANG TẢI..." : `${personaList.length} PERSONA KHẢ DỤNG`}
        </span>
      </div>

      {/* ══════════════════════════════════════
         PERSONA GRID
         ══════════════════════════════════════ */}
      <div className="iv__grid">
        {isLoading ? (
          <div className="iv__label">Đang tải danh sách interviewer...</div>
        ) : personaList.map((persona) => (
          <div key={persona.code} className="iv__card">
            {/* Difficulty badge */}
            <div className="iv__card-difficulty">
              <Badge variant="custom" color={DIFFICULTY_COLORS[persona.difficulty] ?? "#C98A2E"}>
                {persona.difficulty}
              </Badge>
            </div>

            {/* Avatar + Name */}
            <div className="iv__card-top">
              <div className="iv__card-avatar">
                {getPersonaAvatar(persona.avatarUrl, persona.code) ? (
                  <img
                    src={getPersonaAvatar(persona.avatarUrl, persona.code)!}
                    alt={persona.name}
                    className="iv__card-avatar-img"
                  />
                ) : (
                  <span>👤</span>
                )}
              </div>
              <div className="iv__card-identity">
                <h3 className="iv__card-name">{persona.name}</h3>
                <span className="iv__card-role">{persona.role}</span>
                <span className="iv__label">CODE: {persona.code}</span>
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

            {/* CTA */}
            <div className="iv__card-footer">
              <div className="iv__card-stats" />
              <Link
                to={`/interviews/session?persona=${persona.code}`}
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
