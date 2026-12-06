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
  FiVolume2,
} from "react-icons/fi";

/**
 * PersonaSelectionPage — Select interviewer persona.
 * All persona data is served from the DB via /interviews/personas.
 * No static mock data or field merging.
 */
export default function PersonaSelectionPage() {
  const [personaList, setPersonaList] = useState<PersonaResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [previewError, setPreviewError] = useState("");
  const [playingPersonaCode, setPlayingPersonaCode] = useState<string | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
        URL.revokeObjectURL(audioPreviewRef.current.src);
        audioPreviewRef.current = null;
      }
    };
  }, []);

  const handleToggleVoicePreview = async (e: React.MouseEvent, personaCode: string) => {
    e.stopPropagation();

    if (playingPersonaCode === personaCode) {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
        audioPreviewRef.current.currentTime = 0;
        URL.revokeObjectURL(audioPreviewRef.current.src);
        audioPreviewRef.current = null;
      }
      setPlayingPersonaCode(null);
      return;
    }

    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
      audioPreviewRef.current.currentTime = 0;
      URL.revokeObjectURL(audioPreviewRef.current.src);
      audioPreviewRef.current = null;
    }

    let previewUrl: string;
    setPreviewError("");
    try { previewUrl = await interviewService.getPersonaVoicePreviewUrl(personaCode); }
    catch { setPreviewError("Chưa thể tải giọng đọc mẫu. Vui lòng thử lại."); return; }
    const audio = new Audio(previewUrl);
    audioPreviewRef.current = audio;
    setPlayingPersonaCode(personaCode);

    audio.onended = () => {
      URL.revokeObjectURL(previewUrl);
      setPlayingPersonaCode(null);
      audioPreviewRef.current = null;
    };

    audio.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      console.warn("Could not play voice preview for", personaCode);
      setPlayingPersonaCode(null);
      audioPreviewRef.current = null;
    };

    audio.play().catch((err) => {
      URL.revokeObjectURL(previewUrl);
      console.warn("Voice preview audio play error:", err);
      setPlayingPersonaCode(null);
      audioPreviewRef.current = null;
    });
  };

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
      {previewError && <p role="alert">{previewError}</p>}
      {/* ══════════════════════════════════════
         HEADER
         ══════════════════════════════════════ */}
      <div className="iv__header">
        <div>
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
      <div className="iv__grid motion-stagger">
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

            {/* CTA & Voice Preview */}
            <div className="iv__card-footer">
              <button
                type="button"
                onClick={(e) => handleToggleVoicePreview(e, persona.code)}
                className={`iv__card-voice-btn ${
                  playingPersonaCode === persona.code ? "iv__card-voice-btn--active" : ""
                }`}
                title={
                  playingPersonaCode === persona.code
                    ? "Dừng nghe thử giọng"
                    : "Nghe thử giọng đọc Interviewer"
                }
              >
                <FiVolume2
                  size={13}
                  className={playingPersonaCode === persona.code ? "motion-speaking" : ""}
                />
                <span>{playingPersonaCode === persona.code ? "ĐANG PHÁT" : "THỬ GIỌNG"}</span>
              </button>

              <Link
                to={`/interviews/session?persona=${persona.code}`}
                viewTransition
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
