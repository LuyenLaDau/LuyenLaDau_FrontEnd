import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiInfo, FiUser, FiUserCheck, FiVolume2, FiX } from "react-icons/fi";
import { DIFFICULTY_COLORS } from "../../config/difficultyColors";
import { interviewService } from "../../services";
import type { PersonaResponse } from "../../types";
import { getPersonaAvatar } from "../../utils";
import "./TrialPersonaPicker.css";

interface Props {
  personas: PersonaResponse[];
  selectedCode: string;
  onChange: (code: string) => void;
}

export default function TrialPersonaPicker({ personas, selectedCode, onChange }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<PersonaResponse | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [error, setError] = useState("");
  const audio = useRef<{ player: HTMLAudioElement; url: string } | null>(null);
  const request = useRef(0);

  const releaseAudio = () => {
    if (!audio.current) return;
    audio.current.player.onended = null;
    audio.current.player.onerror = null;
    audio.current.player.pause();
    URL.revokeObjectURL(audio.current.url);
    audio.current = null;
  };
  useEffect(() => () => { request.current++; releaseAudio(); }, []);
  useEffect(() => {
    if (detail) dialog.current?.showModal();
  }, [detail]);

  const toggleVoice = async (code: string) => {
    const sequence = ++request.current;
    releaseAudio();
    setError("");
    if (playing === code) { setPlaying(null); return; }
    setPlaying(code);
    try {
      const url = await interviewService.getPersonaVoicePreviewUrl(code);
      if (sequence !== request.current) { URL.revokeObjectURL(url); return; }
      const player = new Audio(url);
      audio.current = { player, url };
      player.onended = () => { releaseAudio(); setPlaying(null); };
      player.onerror = () => {
        releaseAudio(); setPlaying(null);
        setError("Chưa thể phát giọng đọc mẫu. Vui lòng thử lại.");
      };
      await player.play();
    } catch {
      if (sequence !== request.current) return;
      releaseAudio(); setPlaying(null);
      setError("Chưa thể phát giọng đọc mẫu. Vui lòng thử lại.");
    }
  };
  const closeDetail = () => { dialog.current?.close(); setDetail(null); };
  const voiceButton = (persona: PersonaResponse) => <button
    type="button"
    className={`mis-persona-card__minimal-voice-btn ${playing === persona.code ? "mis-persona-card__minimal-voice-btn--active" : ""}`}
    aria-label={`${playing === persona.code ? "Dừng nghe thử giọng" : "Nghe thử giọng"} ${persona.name}`}
    aria-pressed={playing === persona.code}
    onClick={() => void toggleVoice(persona.code)}
  ><FiVolume2 size={14} aria-hidden="true" /></button>;

  return <>
    <div className="mis-persona-grid trial-personas">
      {personas.map(persona => {
        const selected = selectedCode === persona.code;
        const avatar = getPersonaAvatar(persona.avatarUrl, persona.code.toUpperCase());
        const focus = (persona.focusAreas?.length ? persona.focusAreas : persona.tags || []).join(" · ");
        return <article key={persona.code} className={`mis-persona-card--minimal ${selected ? "mis-persona-card--minimal-selected" : ""}`}>
          <input className="trial-personas__radio" type="radio" name={`${id}-persona`} aria-label={persona.name}
            checked={selected} onChange={() => onChange(persona.code)} />
          <div className="mis-persona-card__minimal-top">
            <div className="trial-personas__tools">
              <button type="button" className="mis-persona-card__minimal-info-btn" aria-label={`Xem thông tin ${persona.name}`} onClick={() => setDetail(persona)}><FiInfo size={14} aria-hidden="true" /></button>
              {voiceButton(persona)}
            </div>
          </div>
          <div className="mis-persona-card__minimal-image">
            {avatar ? <img className="mis-persona-card__minimal-img" src={avatar} alt={persona.name} /> : <FiUser className="mis-persona-card__minimal-placeholder" aria-hidden="true" />}
          </div>
          <div className="mis-persona-card__minimal-name-row">
            <h3 className="mis-persona-card__minimal-name" title={persona.name}>{persona.name}</h3>
            {persona.difficulty && <span className="mis-persona-card__minimal-difficulty" style={{ color: DIFFICULTY_COLORS[persona.difficulty] }}>{persona.difficulty}</span>}
          </div>
          <div className="mis-persona-card__minimal-focus" title={focus || persona.role}>{focus || persona.role}</div>
        </article>;
      })}
    </div>
    {error && <p className="trial-personas__error" role="alert">{error}</p>}
    {detail && createPortal(<dialog ref={dialog} className="mis-persona-modal__content trial-persona-dialog" aria-labelledby={`${id}-title`} onCancel={closeDetail} onClose={() => setDetail(null)}>
      <button type="button" className="mis-persona-modal__close" aria-label="Đóng thông tin người phỏng vấn" onClick={closeDetail}><FiX size={20} /></button>
      <div className="mis-persona-modal__header">
        <div className="mis-persona-modal__avatar">
          {getPersonaAvatar(detail.avatarUrl, detail.code.toUpperCase()) ? <img src={getPersonaAvatar(detail.avatarUrl, detail.code.toUpperCase())!} alt="" /> : <FiUser />}
        </div>
        <div><h2 className="mis-setup__card-title" id={`${id}-title`}>{detail.name}</h2><span className="mis-persona-card__role">{detail.role}</span></div>
      </div>
      <div className="mis-persona-modal__body">
        <div><h3 className="mis-setup__label">Mô tả persona</h3><p className="mis-persona-modal__desc">{detail.description}</p></div>
        {!!detail.focusAreas?.length && <div><h3 className="mis-setup__label">Trọng tâm đánh giá</h3><div className="mis-persona-modal__chips">{detail.focusAreas.map(area => <span className="mis-setup__chip" key={area}>{area}</span>)}</div></div>}
      </div>
      <div className="mis-persona-modal__footer">
        <button type="button" className="mis-persona-modal__voice-btn" onClick={() => void toggleVoice(detail.code)}><FiVolume2 aria-hidden="true" />{playing === detail.code ? "Dừng nghe thử" : "Nghe Thử Giọng"}</button>
        <button type="button" className="mis-setup__btn mis-setup__btn--ghost" onClick={closeDetail}>Đóng</button>
        <button type="button" className="mis-setup__btn mis-setup__btn--gold" onClick={() => { onChange(detail.code); closeDetail(); }}><FiUserCheck aria-hidden="true" />Chọn Persona Này</button>
      </div>
      {error && <p className="trial-personas__error" role="alert">{error}</p>}
    </dialog>, document.getElementById("root") || document.body)}
  </>;
}
