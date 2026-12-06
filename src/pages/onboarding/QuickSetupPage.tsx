import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiArrowRight, FiCheck, FiClock, FiFileText, FiMessageSquare, FiShield, FiTarget, FiUser, FiUserCheck } from "react-icons/fi";
import { interviewService } from "../../services";
import { trialService } from "../../services/trialService";
import type { PersonaResponse } from "../../types";
import { getApiErrorMessage } from "../../utils/apiError";
import { AiAccessNotice, AiAccessProvider } from "../../hooks/AiAccessProvider";
import { useAiAccess } from "../../hooks/aiAccessContext";
import TrialCameraCheck from "./TrialCameraCheck";
import TrialPersonaPicker from "./TrialPersonaPicker";
import "./QuickSetupPage.css";
import "../../styles/workspaces.css";

const focusOptions = [
  { value: "Technical Depth", label: "Kiến thức chuyên môn" },
  { value: "System Design", label: "Thiết kế hệ thống" },
  { value: "Problem Solving", label: "Giải quyết vấn đề" },
  { value: "Communication", label: "Giao tiếp" },
  { value: "Culture Fit", label: "Văn hóa và làm việc nhóm" },
];

/** Reuse the setup UI for both account onboarding and the guest trial flow. */
export default function QuickSetupPage({ isTrial = false }: { isTrial?: boolean }) {
  if (isTrial) return <TrialSetup isTrial allowed />;
  return <AiAccessProvider><AuthenticatedQuickSetup /><AiAccessNotice /></AiAccessProvider>;
}

function AuthenticatedQuickSetup() {
  const { allowed } = useAiAccess();
  return <TrialSetup allowed={allowed} />;
}

function TrialSetup({ isTrial = false, allowed }: { isTrial?: boolean; allowed: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const cvMarkdown = (location.state as { cvMarkdown?: string } | null)?.cvMarkdown || "";
  const [step, setStep] = useState<2 | 3>(2);
  const setupRoot = useRef<HTMLElement>(null);
  const [personas, setPersonas] = useState<PersonaResponse[]>([]);
  const [personaCode, setPersonaCode] = useState("");
  const [duration, setDuration] = useState<5 | 10 | 15>(10);
  const [focus, setFocus] = useState(["Technical Depth"]);
  const [strict, setStrict] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [starting, setStarting] = useState(false);
  const requestId = useRef(crypto.randomUUID());
  const started = useRef(false);
  useEffect(() => {
    setupRoot.current?.scrollIntoView?.({ block: "start", behavior: "instant" });
  }, [step]);
  useEffect(() => {
    if (!cvMarkdown) return;
    let active = true;
    void interviewService.getPersonas().then(data => {
      if (!active) return;
      setPersonas(data);
      setPersonaCode(previous => data.some(item => item.code === previous) ? previous : data[0]?.code || "");
      if (!data.length) setError("Hiện chưa có người phỏng vấn. Vui lòng thử lại sau.");
    }).catch(failure => { if (active) setError(getApiErrorMessage(failure, "Chưa tải được danh sách người phỏng vấn.")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt, cvMarkdown]);
  const persona = personas.find(item => item.code === personaCode);
  const valid = !!cvMarkdown && !!persona && focus.length > 0 && !loading;
  const start = async () => {
    if (!valid || !allowed || (!isTrial && strict && !cameraReady) || started.current) return;
    started.current = true; setStarting(true);
    if (isTrial) {
      try {
        const session = await trialService.startInterview({
          startRequestId: requestId.current,
          interviewMode: "chat",
          personaCode,
          targetRole: "Software Engineer",
          seniorityLevel: "FRESHER",
          durationMinutes: 10,
          focusAreas: focus,
          strictMode: false,
          language: "vi",
          cvMarkdown,
        });
        navigate(`/try-interview/session/${session.sessionId}`);
      } catch (failure) {
        started.current = false; setStarting(false);
        setError(getApiErrorMessage(failure, "Chưa thể bắt đầu buổi phỏng vấn dùng thử."));
      }
      return;
    }
    // Do not change the main setup or write its sessionStorage preferences.
    navigate("/interviews/session", { state: {
      isInitializing: true, isTrial: true,
      startPayload: { startRequestId: requestId.current, interviewMode: "chat", personaCode,
        durationMinutes: duration, focusAreas: focus, strictMode: strict, language: "vi", cvMarkdown },
      personaId: personaCode, personaName: persona?.name, interviewMode: "chat",
      durationMinutes: duration, isStrictMode: strict,
    } });
  };
  if (!cvMarkdown) return <section className="guest-setup practice-workspace">
    <h1>Chọn CV để bắt đầu</h1><p>Bước 1 cần hoàn tất trước khi cấu hình buổi phỏng vấn.</p>
    <Link className="guest-setup__primary" to={isTrial ? "/try-interview" : "/cv-upload"}>Quay lại bước chọn CV</Link>
  </section>;
  return <section ref={setupRoot} className="mis-setup guest-setup practice-workspace" aria-labelledby="guest-setup-title">
    <header className="mis-setup__header">
      <div><span className="mis-setup__ref">BUỔI PHỎNG VẤN ĐẦU TIÊN</span>
        <h1 className="mis-setup__title" id="guest-setup-title">Phòng Thiết Lập Mock Interview</h1>
      </div>
    </header>
    <nav className="mis-setup__stepper guest-setup__stepper" aria-label="Các bước chuẩn bị">
      <div className="mis-stepper__track" aria-hidden="true"><div className="mis-stepper__progress" style={{ "--value": step === 2 ? 0.5 : 1 } as React.CSSProperties} /></div>
      <ol className="guest-setup__steps">
        {[
          { number: 1, title: "Chọn CV", subtitle: "Hồ sơ đã sẵn sàng", icon: <FiFileText /> },
          { number: 2, title: "Cấu hình", subtitle: "Persona, thời lượng & trọng tâm", icon: <FiUser /> },
          { number: 3, title: "Xác nhận", subtitle: "Kiểm tra & khởi tạo phỏng vấn", icon: <FiUserCheck /> },
        ].map(item => <li key={item.number} aria-current={step === item.number ? "step" : undefined} className={item.number < step ? "is-complete" : ""}>
          <span className="guest-setup__step-number" aria-hidden="true">{item.number < step ? <FiCheck /> : String(item.number).padStart(2, "0")}</span>
          <span className="guest-setup__step-copy"><small>{item.number < step ? "ĐÃ HOÀN TẤT" : item.number === step ? "ĐANG THỰC HIỆN" : "BƯỚC TIẾP THEO"}</small><strong>{item.title}</strong><span>{item.subtitle}</span></span>
          <span className="guest-setup__step-icon" aria-hidden="true">{item.icon}</span>
        </li>)}
      </ol>
    </nav>
    {error && <div className="mis-error-alert guest-setup__error" role="alert"><p>{error}</p><button className="mis-setup__btn mis-setup__btn--ghost" type="button" onClick={() => { setLoading(true); setError(""); setAttempt(value => value + 1); }}>Thử tải lại</button></div>}
    <div className="mis-setup__content">
      {step === 2 ? <div className="mis-setup__card">
        <div className="mis-setup__card-header"><h2 className="mis-setup__card-title">Persona & Cấu Hình Phỏng Vấn</h2><span className="mis-setup__card-sub">Lựa chọn người phỏng vấn, thời lượng và trọng tâm phù hợp với mục tiêu luyện tập.</span></div>
        <div className="mis-setup__body guest-setup__sections">
          <fieldset><legend className="mis-setup__label"><FiUser aria-hidden="true" /> Chọn người phỏng vấn</legend>
            {loading && <p role="status">Đang tải người phỏng vấn...</p>}
            <TrialPersonaPicker personas={personas} selectedCode={personaCode} onChange={setPersonaCode} />
          </fieldset>
          <div className="guest-setup__context"><FiFileText aria-hidden="true" /><span><strong>CV đã sẵn sàng</strong> · Hồ sơ đã tải lên sẽ được dùng làm bối cảnh cho buổi phỏng vấn.</span><FiCheck aria-hidden="true" /></div>
          <fieldset><legend className="mis-setup__label"><FiMessageSquare aria-hidden="true" /> Chế độ tương tác</legend>
            <div className="mis-setup__mode-grid"><div className="mis-setup__mode-card mis-setup__mode-card--active guest-setup__chat-mode"><FiMessageSquare size={22} className="mis-setup__mode-icon" aria-hidden="true" /><div><h3 className="mis-setup__mode-title">Phỏng vấn bằng Chat</h3><p className="mis-setup__mode-sub">Trả lời câu hỏi bằng văn bản, dựa trên nội dung CV của bạn.</p></div><FiCheck aria-hidden="true" /></div></div>
          </fieldset>
          <fieldset><legend className="mis-setup__label"><FiClock aria-hidden="true" /> Thời lượng mong muốn</legend><div className="mis-setup__scope-grid">
            {(isTrial ? [10] as const : [5, 10, 15] as const).map(minutes => <label key={minutes} className={`mis-setup__scope-btn guest-setup__choice ${duration === minutes ? "mis-setup__scope-btn--active" : ""}`}>
              <input className="guest-setup__choice-input" type="radio" name="trial-duration" aria-label={`${minutes} phút`} checked={duration === minutes} onChange={() => setDuration(minutes)} />
              {minutes === 5 ? "Nhanh" : minutes === 10 ? "Trung bình" : "Tiêu chuẩn"} ({minutes} phút)
            </label>)}
          </div></fieldset>
          <fieldset><legend className="mis-setup__label"><FiTarget aria-hidden="true" /> Trọng tâm đánh giá</legend><div className="mis-setup__chip-grid">
            {focusOptions.map(item => <label key={item.value} className={`mis-setup__chip guest-setup__choice ${focus.includes(item.value) ? "mis-setup__chip--active" : ""}`}>
              <input className="guest-setup__choice-input" type="checkbox" checked={focus.includes(item.value)} onChange={() => setFocus(previous => previous.includes(item.value) ? previous.filter(value => value !== item.value) : [...previous, item.value])} />
              {focus.includes(item.value) && <FiCheck aria-hidden="true" />}{item.label}
            </label>)}
          </div><p className="guest-setup__hint">Chọn ít nhất một khía cạnh bạn muốn luyện tập.</p></fieldset>
          {!focus.length && <p className="guest-setup__validation" role="status">Chọn ít nhất một khía cạnh trọng tâm để tiếp tục.</p>}
        </div>
          <div className="mis-setup__card-footer"><Link className="mis-setup__btn mis-setup__btn--ghost" to={isTrial ? "/try-interview" : "/cv-upload"}><FiArrowLeft aria-hidden="true" /> Chọn CV khác</Link><button type="button" className="mis-setup__btn mis-setup__btn--gold guest-setup__primary" disabled={!valid} onClick={() => { setCameraReady(false); setStep(3); }}>Tiếp tục: Xem lại cấu hình <FiArrowRight aria-hidden="true" /></button></div>
      </div> : <div className="mis-setup__card">
        <div className="mis-setup__card-header"><h2 className="mis-setup__card-title">Xác Nhận & Khởi Tạo Phỏng Vấn</h2><span className="mis-setup__card-sub">Kiểm tra lại toàn bộ cấu hình trước khi mở phòng phỏng vấn thực tế.</span></div>
        <div className="mis-setup__body guest-setup__sections">
          <dl className="mis-setup__summary-box" aria-label="Tóm tắt buổi phỏng vấn">
            {[
              ["Hồ sơ phỏng vấn", "CV đã tải lên"], ["Người phỏng vấn", persona?.name || ""],
              ["Chế độ tương tác", "Chat Interactive"], ["Thời lượng dự kiến", `${duration} phút`],
              ["Trọng tâm đánh giá", focusOptions.filter(item => focus.includes(item.value)).map(item => item.label).join(", ")],
              ["Hình thức giám sát", strict ? "Chế Độ Nghiêm Ngặt (Camera)" : "Phỏng Vấn Thường"],
            ].map(([key, value]) => <div className="mis-setup__summary-row" key={key}><dt className="mis-setup__summary-key">{key}:</dt><dd className="mis-setup__summary-val">{value}</dd></div>)}
          </dl>
          {isTrial ? <div className="guest-setup__context"><FiMessageSquare aria-hidden="true" /><span><strong>Buổi dùng thử: Chat · 10 phút</strong> · Camera và các chế độ giám sát không bật trong lượt dùng thử.</span><FiCheck aria-hidden="true" /></div> : <><fieldset><legend className="mis-setup__label">Hình thức phỏng vấn & giám sát</legend><div className="proctor-choice-grid">
            {[false, true].map(isStrict => <label key={String(isStrict)} className={`proctor-choice-card guest-setup__choice ${strict === isStrict ? `proctor-choice-card--active-${isStrict ? "strict" : "standard"}` : ""}`}>
              <input className="guest-setup__choice-input" type="radio" name="trial-mode" aria-label={isStrict ? "Nghiêm ngặt (chat và giám sát camera)" : "Phỏng vấn chat"} checked={strict === isStrict} onChange={() => { setStrict(isStrict); setCameraReady(false); }} />
              <span className="proctor-choice-card__header"><span className={`proctor-choice-card__tag ${isStrict ? "proctor-choice-card__tag--strict" : ""}`}>{isStrict ? "QUY CHẾ NGHIÊM NGẶT" : "TIÊU CHUẨN // CHAT"}</span><span className={`proctor-choice-card__badge proctor-choice-card__badge--${strict === isStrict ? `active-${isStrict ? "strict" : "standard"}` : "inactive"}`}>{strict === isStrict ? "✓ ĐÃ CHỌN" : "CHỌN"}</span></span>
              <span className="proctor-choice-card__title">{isStrict ? <FiShield aria-hidden="true" /> : <FiMessageSquare aria-hidden="true" />}{isStrict ? "Chế Độ Nghiêm Ngặt" : "Phỏng Vấn Thường"}</span>
              <span className="proctor-choice-card__desc">{isStrict ? "Chat và giám sát camera, kiểm tra độ tập trung và tác phong trong buổi phỏng vấn." : "Tập trung rèn luyện câu trả lời bằng văn bản, không bắt buộc bật camera giám sát."}</span>
            </label>)}
          </div></fieldset>
          {strict && <TrialCameraCheck onReady={setCameraReady} />}</>}
        </div>
        <div className="mis-setup__card-footer"><button type="button" className="mis-setup__btn mis-setup__btn--ghost" disabled={starting} onClick={() => { setCameraReady(false); setStep(2); }}><FiArrowLeft aria-hidden="true" /> Quay lại cấu hình</button><button type="button" className="mis-setup__btn mis-setup__btn--gold guest-setup__primary" disabled={!valid || !allowed || starting || (strict && !cameraReady)} onClick={start}><FiUserCheck aria-hidden="true" />{starting ? "Đang mở phiên..." : "Bắt đầu phỏng vấn"}</button></div>
      </div>}
    </div>
  </section>;
}
