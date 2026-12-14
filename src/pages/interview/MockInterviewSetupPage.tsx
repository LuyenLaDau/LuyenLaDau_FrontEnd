import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAiAccess } from "../../hooks/aiAccessContext";
import { activateOnKeyboard } from "../../utils/keyboard";
import { getApiErrorMessage } from "../../utils/apiError";
import type { SeniorityLevel, PersonaResponse } from "../../types";
import { DIFFICULTY_COLORS } from "../../config/difficultyColors";
import "./InterviewHistory.css";
import { interviewService } from "../../services";
import { getPersonaAvatar } from "../../utils";
import { StrictPolicyModal, CameraCalibrationModal } from "../../components";
import {
  FiUpload,
  FiCheckCircle,
  FiArrowRight,
  FiArrowLeft,
  FiUserCheck,
  FiMessageSquare,
  FiMic,
  FiInfo,
  FiX,
  FiLoader,
  FiAlertCircle,
  FiShield,
  FiVolume2,
} from "react-icons/fi";


const sampleJD = `Vị trí: Senior Backend Engineer (Java / Spring Boot)
Yêu cầu:
- 3+ năm kinh nghiệm phát triển Web Application & Microservices với Spring Boot, PostgreSQL.
- Thành thạo RESTful API, Feign Client, JWT Authentication & JPA/Hibernate.
- Có tư duy tốt về System Design, Caching, và Database Optimization.
- Khả năng giao tiếp tốt, giải quyết vấn đề linh hoạt và làm việc nhóm hiệu quả.`;



export default function MockInterviewSetupPage() {
  const { allowed: aiAllowed } = useAiAccess();
  const navigate = useNavigate();
  const location = useLocation();
  const [initialPreferences] = useState(() => (location.state || {}) as {
    targetRole?: string; seniorityLevel?: string; language?: "vi" | "en"; cvMarkdown?: string; interviewNotice?: string;
  });
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [isLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Step 1: Context Input
  const [contextType, setContextType] = useState<"jd" | "cv" | "text">("jd");
  const [jdText, setJdText] = useState("");
  const [plainText, setPlainText] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvParsedMarkdown, setCvParsedMarkdown] = useState<string | null>(initialPreferences.cvMarkdown || null);
  const [cvParseStatus, setCvParseStatus] = useState<"idle" | "parsing" | "success" | "error">(initialPreferences.cvMarkdown ? "success" : "idle");
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [personaList, setPersonaList] = useState<PersonaResponse[]>([]);
  const [personasLoading, setPersonasLoading] = useState(true);
  const hasLoadedPersonasRef = useRef(false);

  const [selectedPersonaId, setSelectedPersonaId] = useState<string>("STRICT_TECH_LEAD");
  const [detailPersona, setDetailPersona] = useState<PersonaResponse | null>(null);
  const [playingPersonaCode, setPlayingPersonaCode] = useState<string | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const [targetRole, setTargetRole] = useState(initialPreferences.targetRole || "Software Engineer");
  const [experienceLevel, setExperienceLevel] = useState(initialPreferences.seniorityLevel || "Fresher");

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
    try { previewUrl = await interviewService.getPersonaVoicePreviewUrl(personaCode); }
    catch { setErrorMessage("Chưa thể tải giọng đọc mẫu. Vui lòng thử lại."); return; }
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
    if (hasLoadedPersonasRef.current) return;
    hasLoadedPersonasRef.current = true;

    async function loadPersonas() {
      try {
        const dbPersonas = await interviewService.getPersonas();
        if (dbPersonas && dbPersonas.length > 0) {
          setPersonaList(dbPersonas);
          setSelectedPersonaId(dbPersonas[0].code);
        }
      } catch (e) {
        console.warn("Could not fetch personas from DB, using fallback personas:", e);
      } finally {
        setPersonasLoading(false);
      }
    }
    loadPersonas();
  }, []);

  const handlePersonaChange = (code: string) => {
    setSelectedPersonaId(code);
  };

  // Step 4: Mode & Scope
  const [interviewMode, setInterviewMode] = useState<"chat" | "voice">("chat");
  const [durationMinutes, setDurationMinutes] = useState<number>(15);
  const [selectedFocus, setSelectedFocus] = useState<string[]>([
    "Technical Depth",
    "System Design",
  ]);

  // Strict Mode Proctoring State & Modals
  const [isStrictMode, setIsStrictMode] = useState<boolean>(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [showCalibrationModal, setShowCalibrationModal] = useState(false);

  const handleOpenStrictMode = () => {
    setShowPolicyModal(true);
  };

  const handlePolicyAccepted = () => {
    setShowPolicyModal(false);
    setShowCalibrationModal(true);
  };

  const handleCalibrationStart = () => {
    setShowCalibrationModal(false);
    handleStartSession(true);
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSetFile(file);
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndSetFile(file);
  };
  const validateAndSetFile = async (f: File) => {
    const valid = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    // Some browsers leave MIME empty or report PDF/DOCX as a generic binary file.
    // The server still validates the document contents before parsing.
    if (!valid.includes(f.type) && !/\.(pdf|docx)$/i.test(f.name)) {
      setFileError("Chỉ chấp nhận định dạng .PDF hoặc .DOCX");
      return;
    }
    if (f.size === 0) {
      setFileError("File CV không có nội dung. Vui lòng chọn file PDF hoặc DOCX khác.");
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setFileError("Kích thước file không được vượt quá 10MB");
      return;
    }
    setFileError("");
    setCvFile(f);
    setCvParsedMarkdown(null);
    setCvParseStatus("parsing");

    try {
      const res = await interviewService.parseCv(f);
      if (res.status === "success" && res.markdown_text) {
        setCvParsedMarkdown(res.markdown_text);
        setCvParseStatus("success");
      } else {
        setCvParseStatus("error");
        setFileError(res.message || "Không thể phân tích nội dung file CV. Vui lòng thử lại.");
      }
    } catch (err: unknown) {
      console.warn("CV parsing error:", err);
      setCvParseStatus("error");
      setFileError(getApiErrorMessage(err, "Không thể phân tích file CV. Vui lòng thử lại."));
    }
  };

  // Background auto-extraction simulation when JD sample is set
  const handleUseSampleJD = () => {
    setJdText(sampleJD);
    setTargetRole("Senior Backend Engineer");
    setExperienceLevel("Senior");
    setSelectedPersonaId("STRICT_TECH_LEAD");
  };

  const handleToggleFocus = (item: string) => {
    setSelectedFocus((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  // Determine recommended persona based on role & level
  const getRecommendedPersonaId = () => {
    if (targetRole.toLowerCase().includes("backend") || targetRole.toLowerCase().includes("engineer")) {
      return "STRICT_TECH_LEAD";
    }
    if (targetRole.toLowerCase().includes("hr") || experienceLevel === "Fresher") {
      return "BEHAVIORAL_HR";
    }
    if (targetRole.toLowerCase().includes("manager") || targetRole.toLowerCase().includes("product")) {
      return "PRODUCT_MANAGER";
    }
    return "SYSTEM_DESIGN_ENGINEER";
  };

  const recommendedPersonaId = getRecommendedPersonaId();

  // Map experience level to backend enum value
  const mapSeniorityEnum = (level: string): SeniorityLevel => {
    if (level.includes("Fresher") || level.includes("Intern")) return "FRESHER";
    if (level.includes("Junior")) return "JUNIOR";
    if (level.includes("Mid")) return "MID";
    if (level.includes("Senior")) return "SENIOR";
    if (level.includes("Lead") || level.includes("Architect")) return "LEAD";
    return "FRESHER";
  };

  // Step 5: Review & Start Session via Backend API - Direct fast navigation with skeleton loading
  const handleStartSession = (isStrict: boolean = false) => {
    const role = targetRole.trim() ? targetRole.trim() : "Backend Software Engineer";
    const selectedPersonaObj = personaList.find((p) => p.code === selectedPersonaId);
    const personaDisplayName = selectedPersonaObj?.name || selectedPersonaId;

    const startPayload = {
      interviewMode,
      startRequestId: crypto.randomUUID(),
      personaCode: selectedPersonaId,
      targetRole: role,
      seniorityLevel: mapSeniorityEnum(experienceLevel),
      durationMinutes,
      language: initialPreferences.language || "vi",
      strictMode: isStrict,
      focusAreas: selectedFocus,
      jobDescription: jdText.trim() || undefined,
      plainTextNotes: plainText.trim() || undefined,
      cvMarkdown: cvParsedMarkdown || undefined,
    };

    // Preliminary session storage metadata
    sessionStorage.setItem("active_interview_role", role);
    sessionStorage.setItem("active_interview_persona", personaDisplayName);
    sessionStorage.setItem("active_interview_duration_minutes", String(durationMinutes));
    sessionStorage.setItem("active_interview_strict_mode", isStrict ? "true" : "false");

    // Instant transition to interview session room with skeleton loading state
    navigate("/interviews/session", {
      state: {
        isInitializing: true,
        startPayload,
        cvFile: !cvParsedMarkdown && cvFile ? cvFile : undefined,
        targetRole: role,
        personaId: selectedPersonaId,
        personaName: personaDisplayName,
        interviewMode,
        durationMinutes,
        isStrictMode: isStrict,
      },
    });
  };

  const activeSessionId = sessionStorage.getItem("active_interview_session_id");
  const activeRole = sessionStorage.getItem("active_interview_role") || "Backend Software Engineer";

  return (
    <div className="mis-setup">
      {initialPreferences.interviewNotice && <div className="mis-alert" role="status"><FiInfo aria-hidden="true" /><p>{initialPreferences.interviewNotice}</p></div>}
      {/* Active Session Alert Banner */}
      {activeSessionId && (
        <div className="mis-alert">
          <div className="mis-alert__content">
            <div className="mis-alert__badge">
              <span className="mis-alert__pulse" />
              PHIÊN PHỎNG VẤN ĐANG DIỄN RA
            </div>
            <p className="mis-alert__text">
              Bạn có một phiên phỏng vấn vị trí <strong>{activeRole}</strong> chưa hoàn thành.
            </p>
          </div>
          <div className="mis-alert__actions">
            <button
              type="button"
              onClick={() => navigate(`/interviews/session?id=${activeSessionId}`)}
              className="mis-alert__btn mis-alert__btn--primary"
            >
              Tiếp Tục Phỏng Vấn →
            </button>
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem("active_interview_session_id");
                sessionStorage.removeItem("active_interview_role");
                sessionStorage.removeItem("active_interview_persona");
                window.location.reload();
              }}
              className="mis-alert__btn mis-alert__btn--secondary"
            >
              Hủy & Tạo Mới
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mis-setup__header">
        <div>
          <h1 className="mis-setup__title">Phòng Thiết Lập Mock Interview</h1>
        </div>
        <button className="interview-action" onClick={() => navigate("/interviews/history")}>Lịch sử phỏng vấn</button>
      </div>

      {errorMessage && (
        <div className="mis-error-alert">
          <span className="mis-error-alert__icon">⚠️</span>
          <span className="mis-error-alert__text">{errorMessage}</span>
        </div>
      )}

      {/* Visual Stepper */}
      <div className="mis-setup__stepper">
        <div className="mis-stepper__track">
          <div
            className="mis-stepper__progress"
            style={{ "--value": currentStep === 1 ? 0 : currentStep === 2 ? 0.5 : 1 } as React.CSSProperties}
          />
        </div>
      </div>

      <div className="mis-setup__content">
        {/* STEP 1: CONTEXT & EXTRACTED INFO */}
        {currentStep === 1 && (
          <div className="mis-setup__card">
            <div className="mis-setup__card-header">
              <h2 className="mis-setup__card-title">
                Bối Cảnh & Phân Tích Thông Tin
              </h2>
              <span className="mis-setup__card-sub">
                Cung cấp JD/CV, kiểm tra & điều chỉnh thông tin vị trí ứng tuyển.
              </span>
            </div>

            {/* Context Type Tabs */}
            <div className="mis-setup__tabs">
              <button
                className={`mis-setup__tab ${contextType === "jd" ? "mis-setup__tab--active" : ""}`}
                onClick={() => setContextType("jd")}
              >
                Mô Tả Công Việc (JD)
              </button>
              <button
                className={`mis-setup__tab ${contextType === "cv" ? "mis-setup__tab--active" : ""}`}
                onClick={() => setContextType("cv")}
              >
                Tải Lên CV (PDF/DOCX)
              </button>
              <button
                className={`mis-setup__tab ${contextType === "text" ? "mis-setup__tab--active" : ""}`}
                onClick={() => setContextType("text")}
              >
                Ghi Chú Văn Bản
              </button>
            </div>

            {/* Tab 1: JD Input */}
            {contextType === "jd" && (
              <div className="mis-setup__body">
                <div className="flex justify-between items-center mb-2">
                  <label className="mis-setup__label">NỘI DUNG MÔ TẢ CÔNG VIỆC (JD)</label>
                  <button
                    type="button"
                    onClick={handleUseSampleJD}
                    className="mis-setup__sample-btn"
                  >
                    + Dùng JD Mẫu (Senior Backend Java)
                  </button>
                </div>
                <textarea
                  className="mis-setup__textarea"
                  rows={6}
                  placeholder="Dán nội dung JD, yêu cầu kỹ năng, mô tả dự án tại đây..."
                  value={jdText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setJdText(val);
                    const firstLine = val.split("\n")[0]?.replace(/^Vị trí:\s*/i, "").trim();
                    if (firstLine && (targetRole === "Backend Software Engineer" || targetRole === "")) {
                      setTargetRole(firstLine);
                    }
                  }}
                />
              </div>
            )}

            {/* Tab 2: CV File Upload */}
            {contextType === "cv" && (
              <div className="mis-setup__body">
                <div
                  className={`mis-setup__dropzone ${isDragging ? "mis-setup__dropzone--active" : ""} ${cvFile ? "mis-setup__dropzone--has-file" : ""}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => !cvFile && fileInputRef.current?.click()}
                  role={cvFile ? undefined : "button"}
                  tabIndex={cvFile ? undefined : 0}
                  aria-label={cvFile ? undefined : "Chọn CV để phỏng vấn"}
                  onKeyDown={event => activateOnKeyboard(event, () => { if (!cvFile) fileInputRef.current?.click(); })}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    aria-label="Tệp CV"
                    accept=".pdf,.docx"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  {cvFile ? (
                    <div className="mis-setup__file-info">
                      {cvParseStatus === "parsing" ? (
                        <FiLoader size={32} className="text-secondary animate-spin mb-2" />
                      ) : cvParseStatus === "error" ? (
                        <FiAlertCircle size={32} className="text-warning mb-2" />
                      ) : (
                        <FiCheckCircle size={32} className="text-success mb-2" />
                      )}
                      <span className="mis-setup__file-name">{cvFile.name}</span>
                      <span className="mis-setup__file-size">
                        {(cvFile.size / 1024 / 1024).toFixed(2)} MB ·{" "}
                        {cvParseStatus === "parsing"
                          ? "Đang gửi lên AI Server phân tích sang Markdown..."
                          : cvParseStatus === "success"
                            ? `Đã phân tích CV thành công (${cvParsedMarkdown?.length || 0} ký tự)`
                            : "Sẵn sàng phân tích"}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCvFile(null);
                          setCvParsedMarkdown(null);
                          setCvParseStatus("idle");
                        }}
                        className="mis-setup__file-remove"
                      >
                        Đổi file khác
                      </button>
                    </div>
                  ) : (
                    <div className="mis-setup__placeholder">
                      <FiUpload size={32} className="text-secondary mb-2" />
                      <p className="font-bold text-primary">Kéo thả file CV của bạn vào đây</p>
                      <p className="text-base text-neutral-400 mt-1">Hỗ trợ .PDF, .DOCX (Tối đa 10MB)</p>
                    </div>
                  )}
                </div>
                {fileError && <p role="alert" className="text-error text-base mt-2 font-mono">{fileError}</p>}
              </div>
            )}

            {/* Tab 3: Plain Text Input */}
            {contextType === "text" && (
              <div className="mis-setup__body">
                <label className="mis-setup__label">GHÍ CHÚ BỐI CẢNH HOẶC YÊU CẦU ĐẶC BIỆT</label>
                <textarea
                  className="mis-setup__textarea"
                  rows={6}
                  placeholder="Nhập thông tin về dự án cá nhân, chủ đề bạn muốn rèn luyện..."
                  value={plainText}
                  onChange={(e) => setPlainText(e.target.value)}
                />
              </div>
            )}

            {/* Extracted / Editable Confirmation Fields */}
            <div className="mis-setup__body border-t border-neutral-700/30 pt-5 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="mis-setup__label mb-2 block">VỊ TRÍ ỨNG TUYỂN</label>
                  <input
                    type="text"
                    className="mis-setup__input"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="VD: Backend Software Engineer"
                  />
                </div>
                <div>
                  <label className="mis-setup__label mb-2 block">CẤP ĐỘ (LEVEL)</label>
                  <select
                    className="mis-setup__select"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                  >
                    <option value="Intern/Fresher">Intern / Fresher</option>
                    <option value="Junior">Junior (1 - 2 năm)</option>
                    <option value="Mid">Mid-level (2 - 4 năm)</option>
                    <option value="Senior">Senior (4 - 6+ năm)</option>
                    <option value="Tech Lead">Tech Lead / Architect</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Step 1 Actions */}
            <div className="mis-setup__card-footer">
              <span className="mis-setup__hint"></span>
              <button
                type="button"
                className="mis-setup__btn mis-setup__btn--primary"
                onClick={() => setCurrentStep(2)}
              >
                <span>Tiếp Theo: Chọn Phỏng Vấn Viên</span>
                <FiArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PERSONA & MODE SCOPE */}
        {currentStep === 2 && (
          <div className="mis-setup__card">
            <div className="mis-setup__card-header">
              <h2 className="mis-setup__card-title">
                Chọn Phỏng Vấn viên
              </h2>
              <span className="mis-setup__card-sub">
                Chọn người phỏng vấn phù hợp với vị trí và phong cách bạn muốn luyện tập.
              </span>
            </div>

            <div className="mis-setup__body space-y-6">
              {/* Persona Selection Grid - 4 Columns Row */}
              <div>
                <div className="flex justify-between items-center mb-3">
                </div>
                <div className="mis-persona-grid">
                  {personasLoading ? (
                    <div className="mis-setup__hint">Đang tải danh sách interviewer...</div>
                  ) : personaList.map((persona) => {
                    const isSelected = selectedPersonaId === persona.code;
                    const isRecommended = persona.code === recommendedPersonaId;
                    const focusLine = (persona.focusAreas && persona.focusAreas.length > 0
                      ? persona.focusAreas
                      : persona.tags
                    ).join(" · ");

                    return (
                      <div
                        key={persona.code}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        aria-label={`Chọn ${persona.name}`}
                        onKeyDown={event => activateOnKeyboard(event, () => handlePersonaChange(persona.code))}
                        onClick={() => handlePersonaChange(persona.code)}
                        className={`mis-persona-card--minimal ${isSelected ? "mis-persona-card--minimal-selected" : ""
                          }`}
                      >
                        {/* Top bar with Info icon, Voice preview icon, and optional Recommended label */}
                        <div className="mis-persona-card__minimal-top">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailPersona(persona);
                              }}
                              className="mis-persona-card__minimal-info-btn"
                              title="Xem thông tin chi tiết interviewer"
                            >
                              <FiInfo size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleToggleVoicePreview(e, persona.code)}
                              className={`mis-persona-card__minimal-voice-btn ${
                                playingPersonaCode === persona.code
                                  ? "mis-persona-card__minimal-voice-btn--active"
                                  : ""
                              }`}
                              title={
                                playingPersonaCode === persona.code
                                  ? "Dừng nghe thử giọng"
                                  : "Nghe thử giọng đọc của Interviewer"
                              }
                            >
                              <FiVolume2
                                size={14}
                                className={playingPersonaCode === persona.code ? "motion-speaking" : ""}
                              />
                            </button>
                          </div>

                          {isRecommended && (
                            <span className="mis-persona-card__minimal-recommended">
                              ★ Đề xuất
                            </span>
                          )}
                        </div>

                        {/* Image Container */}
                        <div className="mis-persona-card__minimal-image">
                          {getPersonaAvatar(persona.avatarUrl, persona.code) ? (
                            <img
                              src={getPersonaAvatar(persona.avatarUrl, persona.code)!}
                              alt={persona.name}
                              className="mis-persona-card__minimal-img"
                            />
                          ) : (
                            <span className="mis-persona-card__minimal-placeholder">👤</span>
                          )}
                        </div>

                        {/* Name & Difficulty Row */}
                        <div className="mis-persona-card__minimal-name-row">
                          <h4 className="mis-persona-card__minimal-name">{persona.name}</h4>
                          <span
                            className="mis-persona-card__minimal-difficulty"
                            style={{ color: DIFFICULTY_COLORS[persona.difficulty] || "#C98A2E" }}
                          >
                            {persona.difficulty}
                          </span>
                        </div>

                        {/* One-Line Focus String */}
                        <div className="mis-persona-card__minimal-focus" title={focusLine}>
                          {focusLine}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mode Selection */}
              <div>
                <label className="mis-setup__label mb-3 block">CHẾ ĐỘ & PHẠM VI</label>
                <div className="mis-setup__mode-grid">
                  <div
                    onClick={() => setInterviewMode("chat")}
                    role="button"
                    tabIndex={0}
                    aria-pressed={interviewMode === "chat"}
                    onKeyDown={event => activateOnKeyboard(event, () => setInterviewMode("chat"))}
                    className={`mis-setup__mode-card ${interviewMode === "chat" ? "mis-setup__mode-card--active" : ""}`}
                  >
                    <FiMessageSquare size={22} className="mis-setup__mode-icon" />
                    <div>
                      <h4 className="mis-setup__mode-title">Phỏng vấn bằng Chat</h4>
                      <p className="mis-setup__mode-sub">Trả lời câu hỏi bằng văn bản</p>
                    </div>
                  </div>

                  <div
                    onClick={() => setInterviewMode("voice")}
                    role="button"
                    tabIndex={0}
                    aria-pressed={interviewMode === "voice"}
                    onKeyDown={event => activateOnKeyboard(event, () => setInterviewMode("voice"))}
                    className={`mis-setup__mode-card ${interviewMode === "voice" ? "mis-setup__mode-card--active" : ""}`}
                  >
                    <FiMic size={22} className="mis-setup__mode-icon" />
                    <div>
                      <h4 className="mis-setup__mode-title">Phỏng vấn qua Giọng nói</h4>
                      <p className="mis-setup__mode-sub">Hội thoại 1–1 trực tiếp, tự chuyển lượt và hỗ trợ ngắt lời AI</p>
                    </div>
                  </div>
                </div>

                {/* Scope & Duration Selector */}
                <div className="mb-6">
                  <label className="mis-setup__label mb-3 flex items-center gap-1.5">
                    <span>THỜI LƯỢNG MONG MUỐN</span>
                  </label>
                  <div className="mis-setup__scope-grid">
                    {[
                      { label: "Nhanh (5 phút)", mins: 5 },
                      { label: "Trung bình (10 phút)", mins: 10 },
                      { label: "Tiêu chuẩn (15 phút)", mins: 15 },
                      { label: "Chuyên sâu (30 phút)", mins: 30 },
                    ].map((item) => {
                      const isActive = durationMinutes === item.mins;
                      return (
                        <button
                          key={item.mins}
                          type="button"
                          onClick={() => {
                            setDurationMinutes(item.mins);
                          }}
                          className={`mis-setup__scope-btn ${isActive ? "mis-setup__scope-btn--active" : ""}`}
                        >
                          {item.label}
                        </button>
                      );
                    })}

                    {/* Tùy chọn Tùy chỉnh... (tạm đóng lại theo yêu cầu, có thể mở lại khi cần):
                    <button
                      type="button"
                      onClick={() => setIsCustomDuration(true)}
                      className={`mis-setup__scope-btn ${isCustomDuration ? "mis-setup__scope-btn--active" : ""}`}
                    >
                      Tùy chỉnh...
                    </button>
                    */}
                  </div>

                  {/* Khung nhập thời lượng tùy chỉnh (giữ lại ghi chú dùng sau nếu cần):
                  {isCustomDuration && (
                    <div className="mis-setup__custom-duration-row">
                      <span className="mis-setup__custom-label">Thời lượng tùy chỉnh:</span>
                      <div className="mis-setup__custom-input-wrapper">
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={durationMinutes}
                          onChange={(e) => {
                            const val = Math.max(1, Math.min(120, parseInt(e.target.value) || 1));
                            setDurationMinutes(val);
                          }}
                          className="mis-setup__custom-input"
                          placeholder="15"
                        />
                        <span className="mis-setup__custom-unit">phút</span>
                      </div>
                      <span className="mis-setup__custom-hint">(Tối đa 120 phút)</span>
                    </div>
                  )}
                  */}
                </div>
              </div>

              {/* Focus Areas */}
              <div>
                <label className="mis-setup__label mb-3 block">KHÍA CẠNH TRỌNG TÂM</label>
                <div className="mis-setup__chip-grid">
                  {[
                    "Technical Depth",
                    "System Design",
                    "Problem Solving",
                    "Live Coding Logic",
                    "Communication & Soft Skills",
                  ].map((topic) => {
                    const active = selectedFocus.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => handleToggleFocus(topic)}
                        className={`mis-setup__chip ${active ? "mis-setup__chip--active" : ""}`}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step 2 Actions */}
            <div className="mis-setup__card-footer">
              <button
                type="button"
                className="mis-setup__btn mis-setup__btn--ghost"
                onClick={() => setCurrentStep(1)}
              >
                <FiArrowLeft size={16} />
                <span>Quay lại</span>
              </button>
              <button
                type="button"
                className="mis-setup__btn mis-setup__btn--primary"
                onClick={() => setCurrentStep(3)}
              >
                <span>Tiếp Theo: Xác Nhận & Khởi Tạo</span>
                <FiArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: REVIEW & START */}
        {currentStep === 3 && (
          <div className="mis-setup__card">
            <div className="mis-setup__card-header">
              <h2 className="mis-setup__card-title">
                Xác Nhận & Khởi Tạo Phỏng Vấn
              </h2>
              <span className="mis-setup__card-sub">
                Kiểm tra lại toàn bộ cấu hình trước khi mở phòng phỏng vấn thực tế.
              </span>
            </div>

            <div className="mis-setup__body space-y-4">
              <div className="mis-setup__summary-box">
                <div className="mis-setup__summary-row">
                  <span className="mis-setup__summary-key">Vị trí phỏng vấn:</span>
                  <span className="mis-setup__summary-val">{targetRole} ({experienceLevel})</span>
                </div>
                <div className="mis-setup__summary-row">
                  <span className="mis-setup__summary-key">Interviewer Persona:</span>
                  <span className="mis-setup__summary-val">
                    {personaList.find((p) => p.code === selectedPersonaId)?.name || selectedPersonaId}
                  </span>
                </div>
                <div className="mis-setup__summary-row">
                  <span className="mis-setup__summary-key">Chế độ tương tác:</span>
                  <span className="mis-setup__summary-val capitalize">{interviewMode} Interactive</span>
                </div>
                <div className="mis-setup__summary-row">
                  <span className="mis-setup__summary-key">Thời lượng dự kiến:</span>
                  <span className="mis-setup__summary-val">{durationMinutes} phút</span>
                </div>
                <div className="mis-setup__summary-row">
                  <span className="mis-setup__summary-key">Trọng tâm đánh giá:</span>
                  <span className="mis-setup__summary-val">{selectedFocus.join(", ")}</span>
                </div>
                <div className="mis-setup__summary-row">
                  <span className="mis-setup__summary-key">Hình thức giám sát:</span>
                  <span className="mis-setup__summary-val">
                    {isStrictMode ? "Chế Độ Nghiêm Ngặt (Camera AI)" : "Phỏng Vấn Thường"}
                  </span>
                </div>
              </div>

              {/* Lựa chọn hình thức phỏng vấn */}
              <div className="pt-2 border-t border-[#D8D4C8]">
                <span className="font-label text-base uppercase font-bold text-primary block mb-3">
                  HÌNH THỨC PHỎNG VẤN & GIÁM SÁT
                </span>

                <div className="proctor-choice-grid">
                  {/* Tùy chọn 1: Phỏng vấn thường */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setIsStrictMode(false)}
                    aria-pressed={!isStrictMode}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setIsStrictMode(false);
                      }
                    }}
                    className={`proctor-choice-card ${!isStrictMode ? "proctor-choice-card--active-standard" : ""
                      }`}
                  >
                    <div>
                      <div className="proctor-choice-card__header">
                        <span className="proctor-choice-card__tag">
                          TIÊU CHUẨN // CHAT & VOICE
                        </span>
                        <span
                          className={`proctor-choice-card__badge ${!isStrictMode
                              ? "proctor-choice-card__badge--active-standard"
                              : "proctor-choice-card__badge--inactive"
                            }`}
                        >
                          {!isStrictMode ? "✓ ĐÃ CHỌN" : "CHỌN"}
                        </span>
                      </div>
                      <h4 className="proctor-choice-card__title">Phỏng Vấn Thường</h4>
                      <p className="proctor-choice-card__desc">
                        Tập trung rèn luyện câu trả lời qua giọng nói hoặc văn bản, không bắt buộc bật camera giám sát.
                      </p>
                    </div>
                  </div>

                  {/* Tùy chọn 2: Chế độ nghiêm ngặt */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setIsStrictMode(true)}
                    aria-pressed={isStrictMode}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setIsStrictMode(true);
                      }
                    }}
                    className={`proctor-choice-card ${isStrictMode ? "proctor-choice-card--active-strict" : ""
                      }`}
                  >
                    <div>
                      <div className="proctor-choice-card__header">
                        <span className="proctor-choice-card__tag proctor-choice-card__tag--strict">
                          QUY CHẾ NGHIÊM NGẶT
                        </span>
                        <span
                          className={`proctor-choice-card__badge ${isStrictMode
                              ? "proctor-choice-card__badge--active-strict"
                              : "proctor-choice-card__badge--inactive"
                            }`}
                        >
                          {isStrictMode ? "✓ ĐÃ CHỌN" : "CHỌN"}
                        </span>
                      </div>
                      <h4 className="proctor-choice-card__title">
                        <FiShield size={16} className="text-secondary shrink-0" />
                        <span>Chế Độ Nghiêm Ngặt</span>
                      </h4>
                      <p className="proctor-choice-card__desc">
                        Bật camera giám sát tác phong, kiểm tra độ tập trung và chấm điểm trung thực theo chuẩn tuyển dụng.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 Actions */}
            <div className="mis-setup__card-footer flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                className="mis-setup__btn mis-setup__btn--ghost w-full sm:w-auto"
                onClick={() => setCurrentStep(2)}
                disabled={isLoading}
              >
                <FiArrowLeft size={16} />
                <span>Điều chỉnh lại</span>
              </button>

              <button
                type="button"
                className="mis-setup__btn mis-setup__btn--gold w-full sm:w-auto flex items-center justify-center gap-2"
                onClick={() => {
                  if (isStrictMode) {
                    handleOpenStrictMode();
                  } else {
                    handleStartSession(false);
                  }
                }}
                disabled={isLoading || !aiAllowed}
              >
                <FiUserCheck size={16} />
                <span>Bắt đầu phỏng vấn</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Persona Detail Modal */}
      {detailPersona && (
        <div className="mis-persona-modal__overlay">
          <div className="mis-persona-modal__content">
            <button
              type="button"
              onClick={() => setDetailPersona(null)}
              className="mis-persona-modal__close"
            >
              <FiX size={20} />
            </button>

            <div className="mis-persona-modal__header">
              <div className="mis-persona-modal__avatar">
                {getPersonaAvatar(detailPersona.avatarUrl, detailPersona.code) ? (
                  <img
                    src={getPersonaAvatar(detailPersona.avatarUrl, detailPersona.code)!}
                    alt={detailPersona.name}
                    className="mis-persona-card__avatar-img"
                  />
                ) : (
                  <span></span>
                )}
              </div>
              <div>
                <h3 className="mis-setup__card-title">{detailPersona.name}</h3>
                <span className="mis-persona-card__role">{detailPersona.role}</span>
              </div>
            </div>

            <div className="mis-persona-modal__body">
              <div>
                <label className="mis-setup__label">MÔ TẢ PERSONA</label>
                <p className="mis-persona-modal__desc">
                  {detailPersona.description}
                </p>
              </div>

              {detailPersona.focusAreas && (
                <div>
                  <label className="mis-setup__label">TRỌNG TÂM ĐÁNH GIÁ</label>
                  <div className="mis-persona-modal__chips">
                    {detailPersona.focusAreas.map((area: string) => (
                      <span key={area} className="mis-setup__chip">
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mis-persona-modal__footer">
              <button
                type="button"
                onClick={(e) => handleToggleVoicePreview(e, detailPersona.code)}
                className={`mis-persona-modal__voice-btn ${
                  playingPersonaCode === detailPersona.code
                    ? "mis-persona-modal__voice-btn--active"
                    : ""
                }`}
                title="Nghe thử giọng đọc phỏng vấn viên"
              >
                <FiVolume2
                  size={14}
                  className={playingPersonaCode === detailPersona.code ? "motion-speaking" : ""}
                />
                <span>{playingPersonaCode === detailPersona.code ? "Đang phát..." : "Nghe Thử Giọng"}</span>
              </button>

              <button
                type="button"
                onClick={() => setDetailPersona(null)}
                className="mis-setup__btn mis-setup__btn--ghost"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedPersonaId(detailPersona.code);
                  setDetailPersona(null);
                }}
                className="mis-setup__btn mis-setup__btn--gold"
              >
                <FiUserCheck size={14} />
                <span>Chọn Persona Này</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Strict Policy Modal */}
      <StrictPolicyModal
        isOpen={showPolicyModal}
        onClose={() => setShowPolicyModal(false)}
        onProceedToCalibration={handlePolicyAccepted}
      />

      {/* Camera Calibration Modal */}
      <CameraCalibrationModal
        isOpen={showCalibrationModal}
        onClose={() => setShowCalibrationModal(false)}
        onStartInterview={handleCalibrationStart}
      />
    </div>
  );
}
